import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { copyFile, cp, mkdtemp, mkdir, realpath, writeFile, rm, symlink } from 'node:fs/promises'
import { createServer } from 'node:http'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { setTimeout as delay } from 'node:timers/promises'

export async function createTestHost({ testRoute = false, holdMs = 1600, responseMs = 420, controlledPrompts = [] } = {}) {
  const home = await realpath(await mkdtemp(join(tmpdir(), 'radian-fixture-workspace-with-a-long-name-')))
  const appDir = join(home, 'app')
  const root = fileURLToPath(new URL('../../', import.meta.url))
  await mkdir(appDir)
  for (const file of ['src', 'public', 'package.json', 'tsconfig.json', 'vite.config.ts']) {
    await cp(join(root, file), join(appDir, file), { recursive: file === 'src' || file === 'public' })
  }
  await symlink(join(root, 'node_modules'), join(appDir, 'node_modules'), 'dir')
  if (testRoute) await copyFile(join(root, 'tests/fixtures/radian-fixture-route.txt'), join(appDir, 'src/routes/api/radian-fixture.ts'))
  const project = join(home, 'project')
  const agent = join(home, 'pi')
  const heard = []
  const heardImages = []
  const heldReplies = new Map()
  await mkdir(project)
  await mkdir(agent)
  await writeFile(join(project, 'native-tool-fixture.txt'), 'Only the native Pi read tool can see this fixture.')
  const max = 100
  const provider = createServer(async (req,res) => {
    const parts = []
    for await (const chunk of req) parts.push(chunk)
    const request = JSON.parse(Buffer.concat(parts))
    const message = request.messages.filter((m) => m.role === 'user').at(-1)
    const prompt = typeof message.content === 'string' ? message.content : message.content.map((p)=>p.text).join('')
    heard.push(prompt)
    if (Array.isArray(message.content)) {
      heardImages.push(...message.content.filter((part) => part.type === 'image_url').map((part) => ({ prompt, url: part.image_url.url })))
    }
    if (prompt === 'fail') {
      res.writeHead(400, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ error: { message: 'Fixture refused this prompt.' } }))
      return
    }
    res.writeHead(200, { 'content-type': 'text/event-stream' })
    const send = (delta, finish_reason=null) => res.write('data: ' + JSON.stringify({
      id:'fixture', object:'chat.completion.chunk', created:1, model:'fixture',
      choices:[{index:0, delta, finish_reason}],
    }) + '\n\n')
    if (prompt === 'trace') {
      const result = request.messages.find((entry) => entry.role === 'tool' && entry.tool_call_id === 'fixture-read')
      if (!result) {
        send({ role: 'assistant', content: 'I’ll check the fixture.' })
        send({ tool_calls: [{
          index: 0,
          id: 'fixture-read',
          type: 'function',
          function: { name: 'read', arguments: JSON.stringify({ path: 'native-tool-fixture.txt' }) },
        }] })
        send({}, 'tool_calls')
      } else {
        send({ role: 'assistant', content: 'Native fixture reviewed.' })
        send({}, 'stop')
      }
      res.end('data: [DONE]\n\n')
      return
    }
    send({ role:'assistant', content:'Hello ' })
    if (controlledPrompts.includes(prompt)) {
      await new Promise((finish) => {
        heldReplies.set(prompt, finish)
        res.once('close', finish)
      })
      heldReplies.delete(prompt)
    } else {
      await delay(prompt === 'hold' ? holdMs : responseMs)
    }
    if (res.destroyed) return
    send({ content:prompt })
    send({}, 'stop')
    res.end('data: [DONE]\n\n')
  })
  provider.listen(0,'127.0.0.1')
  await once(provider,'listening')
  const baseUrl='http://127.0.0.1:'+provider.address().port+'/v1'
  await writeFile(join(agent,'models.json'),JSON.stringify({providers:{ fixture:{baseUrl, api:'openai-completions', apiKey:'test-not-a-secret', models:[{id:'fixture',input:['text','image']},{id:'alternate',input:['text','image']}]} }}))
  await writeFile(join(agent,'settings.json'),JSON.stringify({ defaultProvider:'fixture', defaultModel:'fixture' }))

  const portProbe = createServer()
  portProbe.listen(0, '127.0.0.1')
  await once(portProbe, 'listening')
  const port = String(portProbe.address().port)
  await new Promise((resolve) => portProbe.close(resolve))
  const addr = `http://127.0.0.1:${port}`
  let app, logs=''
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
  return {
    addr, home, project, agent, heard, heardImages, boot, shutdown, waitFor,
    releaseReply(prompt) {
      const finish = heldReplies.get(prompt)
      if (!finish) throw new Error('No reply is being held for ' + prompt)
      finish()
    },
    get logs() { return logs },
    async dispose() {
      await shutdown()
      provider.closeAllConnections()
      provider.close()
      await rm(home, { recursive: true, force: true })
    },
  }
}
