import assert from 'node:assert/strict'
import { access, mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { createTestHost } from './fixtures/test-host.mjs'

const host = await createTestHost({ testRoute: true })
const { addr, home, project, agent, heard, boot, shutdown, waitFor } = host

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
  await mkdir(join(project,'.pi/extensions'), { recursive: true })
  await mkdir(join(project,'.pi/skills/example'), { recursive: true })
  await mkdir(join(agent,'extensions'), { recursive: true })
  await writeFile(join(agent,'extensions/global-example.ts'), 'export default function () {}')
  await mkdir(join(agent,'prompts'), { recursive: true })
  await writeFile(join(project,'.pi/extensions/project-example.ts'), 'throw new Error("Inspection must not execute this")')
  await writeFile(join(project,'.pi/skills/example/SKILL.md'), '---\nname: example\ndescription: fixture\n---\nPRIVATE-SKILL-CONTENTS')
  await writeFile(join(agent,'prompts/global-example.md'), 'PRIVATE-PROMPT-CONTENTS')
  await action('settings', { path: home }, 400)
  const resources = await action('settings', { path: project })
  assert.deepEqual(resources.extensions, [
    { name:'project-example', scope:'project', path:'.pi/extensions/project-example.ts', status:'configured' },
    { name:'global-example', scope:'global', path:'extensions/global-example.ts', status:'configured' },
    { name:'input-fixture', scope:'global', path:'extensions/input-fixture.ts', status:'configured' },
  ])
  assert.deepEqual(resources.skills, [{ name:'example', scope:'project', path:'.pi/skills/example/SKILL.md', status:'configured' }])
  assert.deepEqual(resources.prompts, [{ name:'global-example', scope:'global', path:'prompts/global-example.md', status:'configured' }])
  assert(!JSON.stringify(resources).includes('PRIVATE'))
  const globals = await action('settings')
  assert.deepEqual(globals.skills, [])
  assert(globals.extensions.every((item) => item.scope === 'global'))
  const globalCatalog = await action('globalModels')
  assert.deepEqual(globalCatalog.current, { provider:'fixture', id:'fixture' })
  assert(globalCatalog.models.some((model) => model.id === 'alternate'))
  assert(!JSON.stringify(globalCatalog).includes('test-not-a-secret'))
  await assert.rejects(access(join(agent, 'auth.json')), { code:'ENOENT' })
  assert.deepEqual(await action('list'), [])
  const created=await action('create',{path:project})
  const examined = await action('settings', { path:project })
  assert.equal(examined.extensions.find((item) => item.scope === 'global').status, 'loaded')
  assert.equal(examined.extensions.find((item) => item.scope === 'project').status, 'configured')
  assert(!JSON.stringify(examined).includes('PRIVATE'))
  assert.equal(created.folderPath,project)
  assert.deepEqual(JSON.parse(created.messagesJson),[])
  const draftRows = await action('list')
  assert.equal(draftRows.length, 1)
  assert.equal(draftRows[0].id, created.id)
  assert.equal(draftRows[0].folderPath, project)
  const id=created.id
  const invalidDelivery = await action('send', { id, prompt: 'must-not-run', delivery: 'replace' }, 400)
  assert.equal(invalidDelivery.error, 'Invalid prompt delivery.')
  const idleSteer = await action('send', { id, prompt: 'must-not-run', delivery: 'steer' }, 400)
  assert.match(idleSteer.error, /Pi has finished/)
  assert(!heard.includes('must-not-run'))
  const models = await action('models', { id })
  assert.deepEqual(models.current, { provider:'fixture', id:'fixture' })
  assert(models.models.some((model) => model.provider === 'fixture' && model.id === 'alternate'))
  assert(!JSON.stringify(models).includes('test-not-a-secret'))
  assert.deepEqual(models.thinking, { current:'off', available:['off'] })
  await action('selectThinking', { id, level:'high' }, 400)
  await action('selectThinking', { id, level:2 }, 400)
  await action('selectModel', { id, provider:'fixture', modelId:'missing' }, 400)
  const selected = await action('selectModel', { id, provider:'fixture', modelId:'alternate' })
  assert.deepEqual(selected.current, { provider:'fixture', id:'alternate' })
  assert.deepEqual(selected.thinking.available, ['off','minimal','low','medium','high'])
  await action('selectThinking', { id, level:'xhigh' }, 400)
  const thinking = await action('selectThinking', { id, level:'high' })
  assert.equal(thinking.thinking.current, 'high')
  const invalidImage = await action('send', {
    id, prompt: 'must-not-run',
    images: [{ type: 'image', mimeType: 'image/png', data: Buffer.from('not a PNG').toString('base64') }],
  }, 400)
  assert.match(invalidImage.error, /does not match/)
  assert.deepEqual(heard, [])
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
  assert.equal(host.heardThinking.get('one'), 'high')
  const after=await action('open',{id})
  assert.equal(after.isStreaming,false)
  assert.equal(JSON.parse(after.messagesJson).filter(m=>m.role==='user').length,1)

  const current=await action('send',{id,prompt:'hold'})
  await events(current.runId,'message_update')
  assert.equal((await action('open', { id })).isStreaming, true)
  const switchedDuringRun = await action('selectModel', { id, provider:'fixture', modelId:'fixture' })
  assert.deepEqual(switchedDuringRun.current, { provider:'fixture', id:'fixture' })
  const queued=await action('send',{id,prompt:'queued'})
  assert.equal(queued.runId,current.runId)
  const stopped=await action('stop',{id})
  assert.deepEqual(stopped.pending,['queued'])
  await waitFor(async()=>!(await action('open',{id})).isStreaming)
  assert.equal((await action('open', { id })).runFailed, false)
  assert.deepEqual((await action('models', { id })).current, { provider:'fixture', id:'fixture' })
  await action('selectModel', { id, provider:'fixture', modelId:'alternate' })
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

  const question = await action('send', { id, prompt: 'choose-input' })
  const request = (await events(question.runId, 'extension_ui_request')).at(-1)[1]
  assert.deepEqual(request, {
    type: 'extension_ui_request', id: request.id, method: 'select',
    title: 'Which shortcut should open search?', options: ['⌘K', '⌘P'],
  })
  assert.deepEqual((await action('open', { id })).pendingInput, [request])
  const response = { type: 'extension_ui_response', id: request.id, value: '⌘P' }
  await action('answer', { id, response: { ...response, value: 'invalid' } }, 400)
  assert.deepEqual(await action('answer', { id, response }), { accepted: true })
  assert.deepEqual(await action('answer', { id, response }), { accepted: false })
  const confirm = (await action('open', { id })).pendingInput[0]
  assert.equal(confirm.method, 'confirm')
  await action('stop', { id })
  assert.deepEqual((await action('open', { id })).pendingInput, [])
  assert.deepEqual(await action('answer', {
    id, response: { type: 'extension_ui_response', id: confirm.id, confirmed: true },
  }), { accepted: false })
  assert(!heard.includes('choose-input'))

  const expiring = await action('send', { id, prompt: 'timeout-input' })
  const timed = (await events(expiring.runId, 'extension_ui_request')).at(-1)[1]
  assert.equal(timed.timeout, 800)
  await waitFor(async () => !(await action('open', { id })).isStreaming)
  assert.deepEqual((await action('open', { id })).pendingInput, [])

  await action('selectThinking', { id, level:'high' })
  await shutdown()
  await boot()
  assert.deepEqual(await action('folders'),[folder])
  const database = new DatabaseSync(join(home, '.radian/db.sqlite'), { readOnly: true })
  assert.equal(database.prepare('PRAGMA user_version').get().user_version, 1)
  assert.equal(database.prepare('SELECT path FROM folders').get().path, project)
  database.close()
  const reopened=await action('open',{id})
  assert.deepEqual((await action('models', { id })).current, { provider:'fixture', id:'alternate' })
  assert.equal((await action('models', { id })).thinking.current, 'high')
  const stagedDraft = await action('create', { path:project, model:{ provider:'fixture', modelId:'alternate' } })
  assert.deepEqual((await action('models', { id:stagedDraft.id })).current, { provider:'fixture', id:'alternate' })
  const newDraft = await action('create', { path:project })
  assert.deepEqual((await action('models', { id:newDraft.id })).current, { provider:'fixture', id:'fixture' })
  assert.equal(reopened.id,id)
  assert.equal(reopened.folderPath,project)
  assert.equal(reopened.runFailed, true)
  assert.deepEqual(JSON.parse(reopened.messagesJson).filter(m=>m.role==='user').map(m=>m.content[0].text),['one','hold','next','queue-first','queue-follow','fail'])
  const startup = await action('mkdir', { path: home, name: 'startup-fixture' })
  await action('register', { path: startup.path })
  const startupSession = await action('create', { path: startup.path })
  const startupRun = await action('send', { id: startupSession.id, prompt: 'startup-must-not-run' })
  const startupRequest = (await events(startupRun.runId, 'extension_ui_request')).at(-1)[1]
  assert.equal(startupRequest.title, 'Start the fixture?')
  await action('stop', { id: startupSession.id })
  assert.deepEqual((await action('open', { id: startupSession.id })).pendingInput, [])
  assert(!heard.includes('startup-must-not-run'))

  const toolRun = await action('send', { id, prompt: 'tool-input' })
  const permission = (await events(toolRun.runId, 'extension_ui_request')).at(-1)[1]
  assert.equal(permission.title, 'Read the fixture?')
  assert.equal((await action('open', { id })).canFollowUp, true)
  const queuedDuringInput = await action('send', { id, prompt: 'queued-during-input' })
  assert.equal(queuedDuringInput.runId, toolRun.runId)
  assert.deepEqual(await action('stop', { id }), { pending: ['queued-during-input'] })
  assert(!heard.includes('queued-during-input'))
  const stoppedToolRun = await action('open', { id })
  assert.deepEqual(stoppedToolRun.pendingInput, [])
  assert(!stoppedToolRun.messagesJson.includes('The unapproved fixture must not be read.'))

  console.log('PASS: SQLite folder persistence, Pi JSONL session discovery, native SSE replay after disconnect, and Stop without queued auto-run')
} catch(error) {
  console.error(host.logs)
  throw error
} finally {
  await host.dispose()
}
