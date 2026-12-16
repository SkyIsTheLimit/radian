import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { createTestHost } from './fixtures/test-host.mjs'

const host = await createTestHost({ holdMs: 2600, responseMs: 1000 })
const { addr, heard, project, agent, boot, waitFor } = host

const output = process.env.RADIAN_CAPTURE_DIR
if (output) await mkdir(output, { recursive: true })
let browser
try {
  await mkdir(join(project, '.pi/skills/example'), { recursive:true })
  await mkdir(join(agent, 'prompts'), { recursive:true })
  await mkdir(join(agent, 'extensions'), { recursive:true })
  await writeFile(join(project, '.pi/skills/example/SKILL.md'), '---\nname: example\ndescription: Sample skill\n---\n')
  await writeFile(join(agent, 'prompts/example-prompt.md'), 'Private prompt body')
  await writeFile(join(agent, 'extensions/example-extension.ts'), 'export default function () {}')
  await boot()
  browser = await chromium.launch({
    headless: true,
    channel: process.env.RADIAN_CHROME_CHANNEL,
  })
  const desktop = await browser.newPage({ viewport: {width: 1440, height: 900} })
  const phone = await browser.newPage({ viewport: {width: 402, height: 874}, isMobile: true, hasTouch: true })
  const errors = []
  for (const page of [desktop, phone]) {
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (entry) => { if (entry.type() === 'error') errors.push(entry.text()) })
  }
  await desktop.goto(addr)
  await phone.goto(addr)
  await desktop.getByText('No Folders Added Yet').waitFor()
  await phone.getByRole('heading', { name: 'Folders', exact: true }).waitFor()
  if (output) await desktop.screenshot({animations:"disabled",path:join(output,'empty-desktop.png')})
  if (output) await phone.screenshot({animations:"disabled",path:join(output,'empty-mobile.png')})

  await phone.getByRole('button',{name:'Add Folder',exact:true}).click()
  await phone.getByRole('heading',{name:'Choose a Folder'}).waitFor()
  await phone.getByRole('button',{name:'project',exact:true}).waitFor()
  const badge = await phone.getByText('WORKSPACE ROOT', { exact: true }).boundingBox()
  const sheet = await phone.getByRole('dialog').boundingBox()
  assert(badge && sheet && badge.x + badge.width < sheet.x + sheet.width, 'Workspace Root badge must fully fit on mobile')
  if (output) await phone.screenshot({animations:"disabled",path:join(output,'folder-mobile.png')})
  await phone.getByRole('button',{name:'Back',exact:true}).click()

  await desktop.locator('main').getByRole('button',{name:'Add Folder'}).click()
  const dialog = desktop.getByRole('dialog')
  await dialog.getByRole('heading',{name:'Choose a Folder'}).waitFor()
  await dialog.getByRole('button',{name:'project',exact:true}).click()
  if (output) await desktop.screenshot({animations:"disabled",path:join(output,'folder-desktop.png')})
  await dialog.getByRole('button',{name:'New',exact:true}).click()
  await dialog.getByRole('heading',{name:'New Folder',exact:true}).waitFor()
  await dialog.getByRole('textbox',{name:'Folder name'}).fill('nested')
  await dialog.getByRole('button',{name:'Create Folder',exact:true}).click()
  await dialog.getByRole('heading',{name:'Choose a Folder'}).waitFor()
  await dialog.getByRole('button',{name:'Use project',exact:true}).click()
  await desktop.getByRole('heading',{name:'Recent activity'}).waitFor()
  await phone.reload()
  await phone.getByRole('heading',{name:'Sessions',exact:true}).waitFor()
  assert.equal(await phone.locator('body img[alt=Radian]:visible').count(), 0)

  await desktop.getByRole('button',{name:'New session',exact:true}).click()
  await desktop.getByText('Select a folder below to start a session.').waitFor()
  if (output) await desktop.screenshot({animations:"disabled",path:join(output,'new-desktop.png')})
  await desktop.getByRole('button',{name:'Select a folder',exact:true}).click()
  await desktop.getByRole('button',{name:/^project/}).last().click()
  await desktop.waitForURL(/sessions\/(?!new)[a-z0-9-]+$/)
  const sessionUrl=desktop.url()
  await desktop.locator('nav').getByRole('link',{name:'New session',exact:true}).waitFor()
  await desktop.getByRole('textbox',{name:'Prompt'}).fill('one')
  await desktop.getByRole('button',{name:'Send prompt'}).click()
  await desktop.getByText('Hello ',{exact:false}).waitFor()
  await phone.goto(sessionUrl)
  await phone.getByRole('textbox',{name:'Prompt'}).waitFor()
  await phone.reload()
  await phone.getByText('Hello one',{exact:true}).waitFor()
  await desktop.getByText('Hello one',{exact:true}).waitFor()
  assert.deepEqual(heard,['one'])
  if (output) await desktop.screenshot({animations:"disabled",path:join(output,'session-desktop.png')})
  if (output) await phone.screenshot({animations:"disabled",path:join(output,'session-mobile.png')})

  for (const [page, surface] of [[desktop,'desktop'], [phone,'mobile']]) {
    await page.getByRole('button', { name:'Choose model' }).click()
    const model = page.locator(surface === 'desktop' ? '[data-slot=popover-content]' : '[data-slot=sheet-content]')
    await model.getByRole('button', { name:'fixture', exact:true }).waitFor()
    if (output) await model.evaluate((node) => Promise.allSettled(node.getAnimations().map((animation) => animation.finished)))
    if (output) await page.screenshot({ animations:'disabled', path:join(output, `models-providers-${surface}.png`) })
    await model.getByRole('button', { name:'fixture', exact:true }).click()
    await model.getByRole('button', { name:'Back to providers' }).click()
    const search = model.getByRole('textbox', { name:'Search models' })
    await search.fill('alternate')
    await model.getByRole('button', { name:'alternate', exact:true }).waitFor()
    if (output) await page.screenshot({ animations:'disabled', path:join(output, `models-search-${surface}.png`) })
    await model.getByRole('button', { name:'Clear search' }).click()
    await search.fill('alternate')
    await model.getByRole('button', { name:'alternate', exact:true }).click()
    await model.waitFor({ state:'hidden' })
    assert.equal(await page.getByRole('button', { name:'Choose model' }).innerText(), 'alternate')

    await page.getByRole('button', { name:'Settings', exact:true }).click()
    const settings = page.getByRole('dialog', { name:'Settings' })
    await settings.getByText('example', { exact:true }).waitFor()
    assert.deepEqual((await settings.getByRole('heading', { level:3 }).allTextContents()), ['Project','Global'])
    if (output) await page.screenshot({ animations:'disabled', path:join(output, `settings-skills-${surface}.png`) })
    await settings.getByRole('tab',{ name:'Prompts' }).click()
    await settings.getByText('/example-prompt', { exact:true }).waitFor()
    assert.equal(await settings.getByText('Private prompt body').count(), 0)
    await settings.getByRole('tab',{ name:'Extensions' }).click()
    await settings.getByText('example-extension', { exact:true }).waitFor()
    await settings.getByText('Loaded', { exact:true }).waitFor()
    if (output) await page.screenshot({ animations:'disabled', path:join(output, `settings-extensions-${surface}.png`) })
    await page.keyboard.press('Escape')
    await settings.waitFor({ state:'hidden' })
  }

  await desktop.getByRole('textbox',{name:'Prompt'}).fill('hold')
  await desktop.getByRole('button',{name:'Send prompt'}).click()
  await desktop.getByRole('button',{name:'Stop',exact:true}).waitFor()
  await waitFor(()=>heard.includes('hold'))
  await desktop.getByRole('textbox',{name:'Prompt'}).fill('queued')
  await desktop.getByRole('button',{name:'Send follow up',exact:true}).click()
  await desktop.waitForFunction(()=>globalThis.document.querySelector('textarea').value==='')
  await desktop.getByRole('button',{name:'Stop',exact:true}).click()
  await desktop.waitForFunction(()=>globalThis.document.querySelector('textarea').value==='queued')
  await desktop.getByRole('button',{name:'Send prompt',exact:true}).waitFor()
  assert.equal(await desktop.getByRole('alert').filter({ hasText: 'Run failed' }).count(), 0)
  await desktop.getByRole('textbox',{name:'Prompt'}).fill('next')
  await desktop.getByRole('button',{name:'Send prompt',exact:true}).click()
  await desktop.getByText('Hello next',{exact:true}).waitFor()
  assert.deepEqual(heard,['one','hold','next'])

  await desktop.getByRole('textbox', { name: 'Prompt' }).fill('fail')
  await desktop.getByRole('button', { name: 'Send prompt', exact: true }).click()
  await desktop.getByRole('alert').filter({ hasText: 'Run failed' }).waitFor()
  await desktop.locator('nav').getByText('Run failed', { exact: true }).waitFor()
  await phone.reload()
  await phone.getByRole('alert').filter({ hasText: 'Run failed' }).waitFor()
  if (output) {
    await desktop.screenshot({ animations: 'disabled', path: join(output, 'failed-desktop.png') })
    await phone.screenshot({ animations: 'disabled', path: join(output, 'failed-mobile.png') })
  }
  await desktop.getByRole('textbox', { name: 'Prompt' }).fill('recover')
  await desktop.getByRole('button', { name: 'Send prompt', exact: true }).click()
  await desktop.getByText('Hello recover', { exact: true }).waitFor()
  assert.equal(await desktop.getByRole('alert').filter({ hasText: 'Run failed' }).count(), 0)
  assert.deepEqual(heard, ['one', 'hold', 'next', 'fail', 'recover'])

  await desktop.getByRole('button',{name:'New session',exact:true}).click()
  await desktop.waitForURL((url)=>url.href!==sessionUrl && /sessions\/(?!new)[a-z0-9-]+$/.test(url.pathname))
  await desktop.getByText('What would you like to work on?').waitFor()
  await desktop.locator('nav').getByRole('link',{name:'New session',exact:true}).waitFor()
  assert.deepEqual(errors, [], 'no browser runtime errors')
  console.log('PASS: desktop and mobile responsive overlay flows, folder registration, folderless and inherited drafts, Pi browser streaming and phone reload, Stop recovery')
} catch(error) {
  console.error(host.logs)
  throw error
} finally {
  await browser?.close()
  await host.dispose()
}
