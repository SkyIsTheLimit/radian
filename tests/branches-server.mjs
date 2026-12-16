import assert from 'node:assert/strict'
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { createTestHost } from './fixtures/test-host.mjs'

const host = await createTestHost({ testRoute: true })
const { addr, home, project, boot, shutdown, heard } = host
const agent = join(home, 'pi')
await mkdir(join(agent, 'extensions'), { recursive: true })
await writeFile(join(agent, 'extensions', 'branches.ts'), `
  import { appendFileSync, existsSync } from 'node:fs'
  import { join } from 'node:path'
  const root = process.env.PI_CODING_AGENT_DIR
  export default function (pi) {
    function record(event) { appendFileSync(join(root, 'lifecycle.jsonl'), JSON.stringify(event) + '\\n') }
    pi.on('session_before_fork', (event) => {
      record(event)
      if (existsSync(join(root, 'cancel-fork'))) return { cancel: true }
    })
    pi.on('session_start', record)
    pi.on('session_shutdown', record)
  }
`)
const lifecycle = join(agent, 'lifecycle.jsonl')
async function hookEvents() {
  const contents = await readFile(lifecycle, 'utf8').catch(() => '')
  return contents.trim().split('\n').filter(Boolean).map(line => JSON.parse(line))
}
async function sessionFiles() {
  return (await readdir(join(agent, 'sessions'), { recursive: true }))
    .filter(file => file.endsWith('.jsonl')).sort()
}
function userTexts(snapshot) {
  return JSON.parse(snapshot.messagesJson).filter(message => message.role === 'user')
    .map(message => message.content[0].text)
}

async function action(action, data = {}, expectedStatus = 200) {
  const response = await fetch(addr + '/api/radian-fixture', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ action, ...data }),
    signal: AbortSignal.timeout(5000),
  })
  const body = await response.json()
  assert.equal(response.status, expectedStatus, action + ' ' + JSON.stringify(body))
  return body
}

try {
  await boot()
  await action('register', { path: project })
  const { id } = await action('create', { path: project })
  await action('send', { id, prompt: 'one' })
  await host.waitFor(async () => !(await action('open', { id })).isStreaming)
  const originalBranch = await action('branches', { id })
  const originalUser = originalBranch.entries.find(entry => entry.role === 'user')
  const originalAssistant = originalBranch.entries.find(entry => entry.role === 'assistant')
  assert(originalBranch.messageEntryIds.includes(originalUser.id))
  assert(originalBranch.messageEntryIds.includes(originalAssistant.id))
  assert.deepEqual(userTexts(await action('preview', { id, entryId: originalUser.id })), ['one'])
  assert.equal((await action('branches', { id })).activeLeafId, originalBranch.activeLeafId)
  assert.match((await action('fork', { id, entryId: originalAssistant.id }, 400)).error, /Only a user prompt/)
  const beforeDraftFork = await sessionFiles()
  await writeFile(join(agent, 'cancel-fork'), '')
  assert.deepEqual(await action('fork', { id, entryId: originalUser.id }), { cancelled: true })
  assert.deepEqual(await sessionFiles(), beforeDraftFork)
  await rm(join(agent, 'cancel-fork'))
  const firstFork = await action('fork', { id, entryId: originalUser.id })
  assert(!firstFork.cancelled)
  assert.equal(firstFork.isPersisted, false)
  assert.equal(firstFork.draft, 'one')
  assert.notEqual(firstFork.session.id, id)
  assert.deepEqual(userTexts(firstFork.session), [])
  assert.deepEqual(await sessionFiles(), beforeDraftFork)
  // A new native fork is staged, so its start hooks bind when its first run starts.
  const childId = firstFork.session.id
  await action('send', { id: childId, prompt: 'choose-input' })
  await host.waitFor(async () => (await action('open', { id: childId })).pendingInput.length === 1)
  const childInput = (await action('open', { id: childId })).pendingInput[0]
  assert.equal(childInput.method, 'select')
  assert.deepEqual((await action('open', { id })).pendingInput, [])
  const answer = (requestId, value) => ({ type: 'extension_ui_response', id: requestId, value })
  assert.deepEqual(await action('answer', { id, response: answer(childInput.id, '⌘P') }), { accepted: false })
  assert.deepEqual(await action('answer', { id: childId, response: answer(childInput.id, '⌘P') }), { accepted: true })
  await host.waitFor(async () => (await action('open', { id: childId })).pendingInput[0]?.method === 'confirm')
  await action('stop', { id: childId })
  assert.deepEqual((await action('open', { id: childId })).pendingInput, [])
  assert.deepEqual((await action('open', { id })).pendingInput, [])
  const hooks = await hookEvents()
  assert(hooks.some(event => event.type === 'session_before_fork' && event.entryId === originalUser.id))
  assert(hooks.some(event => event.type === 'session_start' && event.reason === 'fork' && event.previousSessionFile))
  assert(hooks.some(event => event.type === 'session_shutdown' && event.reason === 'fork'))

  const awaiting = await action('send', { id, prompt: 'cancel-input' })
  assert(awaiting.runId)
  await host.waitFor(async () => (await action('open', { id })).pendingInput.length === 1)
  const oldInput = (await action('open', { id })).pendingInput[0]
  assert.match((await action('fork', { id, entryId: originalUser.id }, 400)).error, /Answer or stop/)
  assert.deepEqual((await action('open', { id })).pendingInput.map(input => input.id), [oldInput.id])
  assert.deepEqual(await action('answer', { id, response: answer(oldInput.id, '⌘K') }), { accepted: true })
  await host.waitFor(async () => (await action('open', { id })).pendingInput[0]?.method === 'confirm')
  await action('stop', { id })
  assert.deepEqual((await action('open', { id })).pendingInput, [])

  const current=await action('send',{id,prompt:'hold'})
  assert(current.runId)
  await host.waitFor(() => heard.includes('hold'))
  const duringRun = await action('branches', { id })
  const holdEntry = duringRun.entries.filter(entry => entry.role === 'user').at(-1)
  assert.match((await action('continue', { id, entryId: originalAssistant.id }, 400)).error, /current response/)
  const runningFork = await action('fork', { id, entryId: holdEntry.id })
  assert.equal(runningFork.isPersisted, true)
  assert.equal(runningFork.draft, 'hold')
  assert.deepEqual(userTexts(runningFork.session), ['one'])
  assert.deepEqual(runningFork.session.pendingInput, [])
  assert.deepEqual(await action('answer', { id: runningFork.session.id, response: answer(oldInput.id, '⌘P') }), { accepted: false })
  const originalAfterFork = await action('open', { id })
  assert.equal(originalAfterFork.id, id)
  assert.equal(originalAfterFork.isStreaming, false)
  assert.deepEqual(userTexts(originalAfterFork), ['one', 'hold'])
  assert.deepEqual(originalAfterFork.pendingInput, [])

  const path = join(agent, 'sessions', (await sessionFiles()).find(file => file.includes(id)))
  const originalBytes = await readFile(path)
  await writeFile(path, Buffer.concat([originalBytes, Buffer.from('{"truncated":')]))
  const withTail = await readFile(path)
  await shutdown()
  await boot()
  const coldPreview = await action('preview', { id, entryId: originalAssistant.id })
  assert.deepEqual(await readFile(path), withTail)
  assert.deepEqual(userTexts(coldPreview), ['one'])
  await writeFile(path, originalBytes)
  const switched = await action('continue', { id, entryId: originalAssistant.id })
  assert.equal(switched.session.id, id)
  assert.equal(switched.activeLeafId, originalAssistant.id)
  assert.equal(switched.draft, null)
  assert.deepEqual(userTexts(switched.session), ['one'])
  assert.deepEqual(await readFile(path), originalBytes)

  const redraft = await action('continue', { id, entryId: holdEntry.id })
  assert.equal(redraft.draft, 'hold')
  assert.deepEqual(userTexts(redraft.session), ['one'])
  assert.deepEqual(heard, ['one', 'hold'])
  console.log('PASS: native branch preview/switch/fork, native source settlement, extension lifecycle')
} catch (error) {
  console.error(host.logs)
  throw error
} finally {
  await host.dispose()
}
