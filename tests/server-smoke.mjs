import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { copyFile, cp, mkdtemp, mkdir, realpath, writeFile, rm, symlink } from 'node:fs/promises'
import { createServer } from 'node:http'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'
import { setTimeout as delay } from 'node:timers/promises'

const home = await realpath(await mkdtemp(join(tmpdir(), 'radian-fixture-')))
const appDir = join(home, 'app')
const root = fileURLToPath(new URL('../', import.meta.url))
await mkdir(appDir)
for (const file of ['src', 'package.json', 'tsconfig.json', 'vite.config.ts']) {
  await cp(join(root, file), join(appDir, file), { recursive: file === 'src' })
}
await symlink(join(root, 'node_modules'), join(appDir, 'node_modules'), 'dir')
await copyFile(join(root, 'tests/fixtures/radian-fixture-route.txt'), join(appDir, 'src/routes/api/radian-fixture.ts'))
const project = join(home, 'project')
const agent = join(home, 'pi')
const heard = []
await mkdir(project)
await mkdir(agent)
const max = 100
const provider = createServer(async (req,res) => {
  const parts = []
  for await (const chunk of req) parts.push(chunk)
  const request = JSON.parse(Buffer.concat(parts))
  const message = request.messages.filter((m) => m.role === 'user').at(-1)
  const prompt = typeof message.content === 'string' ? message.content : message.content.map((p)=>p.text).join('')
  heard.push(prompt)
  res.writeHead(200, { 'content-type': 'text/event-stream' })
  const send = (delta, finish_reason=null) => res.write('data: ' + JSON.stringify({
    id:'fixture', object:'chat.completion.chunk', created:1, model:'fixture',
    choices:[{index:0, delta, finish_reason}],
  }) + '\n\n')
  send({ role:'assistant', content:'Hello ' })
  await delay(prompt === 'hold' ? 1600 : 420)
  if (res.destroyed) return
  send({ content:prompt })
  send({}, 'stop')
  res.end('data: [DONE]\n\n')
})
provider.listen(0,'127.0.0.1')
await once(provider,'listening')
const baseUrl='http://127.0.0.1:'+provider.address().port+'/v1'
await writeFile(join(agent,'models.json'),JSON.stringify({providers:{ fixture:{baseUrl, api:'openai-completions', apiKey:'test-not-a-secret', models:[{id:'fixture'}]} }}))
await writeFile(join(agent,'settings.json'),JSON.stringify({ defaultProvider:'fixture', defaultModel:'fixture' }))

const portProbe = createServer()
portProbe.listen(0, '127.0.0.1')
await once(portProbe, 'listening')
const port = String(portProbe.address().port)
await new Promise((resolve) => portProbe.close(resolve))
const addr = `http://127.0.0.1:${port}`
let app, logs=''
const url= addr+'/api/radian-fixture'
async function action(action, data={}, expectedStatus=200) {
  const response=await fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action,...data})})
  const body=await response.json()
  assert.equal(response.status,expectedStatus,action+' '+JSON.stringify(body))
  return body
}
async function boot() {
  app=spawn(process.execPath,['node_modules/vite/bin/vite.js','dev','--host','127.0.0.1','--port',port,'--strictPort'],{
    cwd: appDir,
    env:{PATH:process.env.PATH, HOME:home, PI_CODING_AGENT_DIR:agent, CI:'true', TERM:'dumb'},
    stdio:['ignore','pipe','pipe'],
  })
  app.stderr.on('data',data=>{logs+= data})
  app.stdout.on('data',data=>{logs+= data})
  for (let i=0;i<max;i++) {
    if (app.exitCode!==null) throw new Error('Vite exited: '+logs)
    const response=await fetch(addr).catch(()=>null)
    if(response?.ok) return
    await delay(100)
  }
  throw new Error('Vite unready: '+logs)
}
async function shutdown() {
  if (app?.exitCode===null) {
    app.kill()
    await once(app,'exit')
  }
}
async function waitFor(check) {
  for(let i=0;i<max;i++) {
    if(await check()) return
    await delay(50)
  }
  throw new Error('Timed out')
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
  const replacement=await action('send',{id,prompt:'next'})
  assert.notEqual(replacement.runId,current.runId)
  await events(replacement.runId,'agent_settled')
  assert.deepEqual(heard,['one','hold','next'])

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
  assert.deepEqual(JSON.parse(reopened.messagesJson).filter(m=>m.role==='user').map(m=>m.content[0].text),['one','hold','next'])
  console.log('PASS: SQLite folder persistence, Pi JSONL session discovery, native SSE replay after disconnect, and Stop without queued auto-run')
} catch(error) {
  console.error(logs)
  throw error
} finally {
  await shutdown()
  provider.closeAllConnections()
  provider.close()
  await rm(home,{recursive:true,force:true})
}
