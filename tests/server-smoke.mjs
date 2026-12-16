import assert from 'node:assert/strict'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { createTestHost } from './fixtures/test-host.mjs'

const host = await createTestHost({ testRoute: true })
const { addr, home, project, heard, boot, shutdown, waitFor } = host

const url= addr+'/api/radian-fixture'
async function action(action, data={}, expectedStatus=200) {
  const response=await fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action,...data})})
  const body=await response.json()
  assert.equal(response.status,expectedStatus,action+' '+JSON.stringify(body))
  return body
}
async function events(runId, through, lastId=0) {
  const abort = new AbortController()
  const response=await fetch(addr+'/api/runs/'+runId+'/events',{
    signal:abort.signal, headers:{'Last-Event-ID':String(lastId)},
  })
  assert.equal(response.status,200)
  const reader=response.body.pipeThrough(new TextDecoderStream()).getReader()
  let text=''
  const received=[]
  try {
    const timer=setTimeout(()=>abort.abort(),5_000)
    try {
      while(true) {
        const {value,done}=await reader.read()
        if(done) throw new Error('SSE closed before '+through)
        text+=value
        let boundary
        while((boundary=text.indexOf('\n\n'))>=0) {
          const frame=text.slice(0,boundary)
          text=text.slice(boundary+2)
          const match=frame.match(/^id: (\d+)\ndata: (.*)$/)
          if (!match) continue
          const native=JSON.parse(match[2])
          assert(native.type)
          assert.equal(native.runId,undefined)
          received.push([Number(match[1]),native])
          if(native.type===through) return received
        }
      }
    } finally { clearTimeout(timer) }
  } finally { abort.abort() }
}

try {
  await boot()
  assert.deepEqual(await action('folders'),[])
  assert.deepEqual(await action('list'),[])
  const invalid=await action('mkdir',{path:project,name:'../escape'},400)
  assert.match(invalid.error,/single folder name/)
  const nested=await action('mkdir',{path:project,name:'nested'})
  assert.deepEqual((await action('browse',{path:project})).entries,[nested])
  const folder=await action('register',{path:project})
  await action('register',{path:project})
  assert.deepEqual(await action('folders'),[folder])
  const created=await action('create',{path:project})
  assert.equal(created.folderPath,project)
  assert.deepEqual(JSON.parse(created.messagesJson),[])
  const draftRows = await action('list')
  assert.equal(draftRows.length, 1)
  assert.equal(draftRows[0].id, created.id)
  assert.equal(draftRows[0].folderPath, project)
  const id=created.id
  const first=await action('send',{id,prompt:'one'})
  assert.notEqual(first.runId,id)
  const partial=await events(first.runId,'message_update')
  assert(partial.some(([,e])=>e.type==='agent_start'))
  const resumed=await action('open',{id})
  assert.equal(resumed.runId,first.runId)
  assert.equal(resumed.isStreaming,true)
  const rows = await action('list')
  assert.equal(rows.length, 1)
  assert.equal(rows[0].id, id)
  assert.equal(rows[0].preview, 'one')
  const reconnect=await events(first.runId,'agent_settled',partial.at(-1)[0])
  assert(reconnect[0][0]>partial.at(-1)[0])
  assert.deepEqual(heard,['one'])
  const after=await action('open',{id})
  assert.equal(after.isStreaming,false)
  assert.equal(JSON.parse(after.messagesJson).filter(m=>m.role==='user').length,1)

  const current=await action('send',{id,prompt:'hold'})
  await events(current.runId,'message_update')
  const queued=await action('send',{id,prompt:'queued'})
  assert.equal(queued.runId,current.runId)
  const stopped=await action('stop',{id})
  assert.deepEqual(stopped.pending,['queued'])
  await waitFor(async()=>!(await action('open',{id})).isStreaming)
  assert.equal((await action('open', { id })).runFailed, false)
  const replacement=await action('send',{id,prompt:'next'})
  assert.notEqual(replacement.runId,current.runId)
  await events(replacement.runId,'agent_settled')
  assert.deepEqual(heard,['one','hold','next'])

  const queuedRun = await action('send', { id, prompt: 'queue-first' })
  await events(queuedRun.runId, 'message_update')
  const followUp = await action('send', { id, prompt: 'queue-follow' })
  assert.equal(followUp.runId, queuedRun.runId)
  await waitFor(() => heard.includes('queue-follow'))
  assert.equal((await action('open', { id })).runId, queuedRun.runId)
  assert.equal((await action('open', { id })).isStreaming, true)
  await events(queuedRun.runId, 'agent_settled')
  assert.equal((await action('open', { id })).isStreaming, false)
  assert.deepEqual(heard, ['one', 'hold', 'next', 'queue-first', 'queue-follow'])

  const failed = await action('send', { id, prompt: 'fail' })
  assert.notEqual(failed.runId, queuedRun.runId)
  const failedEvents = await events(failed.runId, 'agent_settled')
  assert(failedEvents.some(([, event]) => event.type === 'agent_end'
    && event.messages.some((message) => message.role === 'assistant' && message.stopReason === 'error')))
  assert.equal((await action('open', { id })).runFailed, true)
  assert.equal((await action('list'))[0].runFailed, true)

  await shutdown()
  await boot()
  assert.deepEqual(await action('folders'),[folder])
  const database = new DatabaseSync(join(home, '.radian/db.sqlite'), { readOnly: true })
  assert.equal(database.prepare('PRAGMA user_version').get().user_version, 1)
  assert.equal(database.prepare('SELECT path FROM folders').get().path, project)
  database.close()
  const reopened=await action('open',{id})
  assert.equal(reopened.id,id)
  assert.equal(reopened.folderPath,project)
  assert.equal(reopened.runFailed, true)
  assert.deepEqual(JSON.parse(reopened.messagesJson).filter(m=>m.role==='user').map(m=>m.content[0].text),['one','hold','next','queue-first','queue-follow','fail'])
  console.log('PASS: SQLite folder persistence, Pi JSONL session discovery, native SSE replay after disconnect, and Stop without queued auto-run')
} catch(error) {
  console.error(host.logs)
  throw error
} finally {
  await host.dispose()
}
