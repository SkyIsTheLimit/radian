import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { createTestHost } from './fixtures/test-host.mjs'

const host = await createTestHost({ holdMs: 15_000, responseMs: 200 })
const output = process.env.RADIAN_CAPTURE_DIR
if (output) await mkdir(output, { recursive: true })
let browser

try {
  await host.boot()
  browser = await chromium.launch({ headless: true, channel: process.env.RADIAN_CHROME_CHANNEL })
  const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const mobile = await browser.newPage({ viewport: { width: 402, height: 874 }, isMobile: true, hasTouch: true })
  const errors = []
  for (const page of [desktop, mobile]) page.on('pageerror', error => errors.push(error.message))
  const prompt = page => page.getByRole('textbox', { name: 'Prompt' })
  const send = async (page, text) => {
    await prompt(page).fill(text)
    await page.getByRole('button', { name: 'Send prompt', exact: true }).click()
  }
  const screenshot = async (page, name) => {
    if (output) await page.screenshot({ animations: 'disabled', path: join(output, name + '.png') })
  }

  await desktop.goto(host.addr)
  await desktop.locator('main').getByRole('button', { name: 'Add Folder' }).click()
  const dialog = desktop.getByRole('dialog')
  await dialog.getByRole('button', { name: 'project', exact: true }).click()
  await dialog.getByRole('button', { name: 'Use project', exact: true }).click()
  await desktop.getByRole('heading', { name: 'Recent activity' }).waitFor()
  await desktop.getByRole('button', { name: 'New session', exact: true }).click()
  await desktop.getByRole('button', { name: 'Select a folder', exact: true }).click()
  await desktop.getByRole('button', { name: /^project/ }).last().click()
  await desktop.waitForURL(/sessions\/(?!new)[a-z0-9-]+$/)
  const source = desktop.url()
  await send(desktop, 'Explore the shared project')
  await desktop.getByText('Hello Explore the shared project', { exact: true }).waitFor()
  await send(desktop, 'Keep the folder picker visible')
  const selectedPrompt = desktop.getByRole('button', { name: 'Prompt actions' }).filter({ hasText: 'Keep the folder picker visible' })
  await desktop.getByText('Hello Keep the folder picker visible', { exact: true }).waitFor()
  await selectedPrompt.click()
  await desktop.getByRole('button', { name: 'Branch', exact: true }).click()
  const pane = desktop.getByRole('complementary', { name: 'Branches' })
  await pane.waitFor()
  assert.equal(Math.round((await pane.boundingBox()).width), 352)
  const paneBox = await pane.boundingBox()
  const composerBox = await prompt(desktop).boundingBox()
  assert(composerBox.x + composerBox.width <= paneBox.x)
  await desktop.getByText('Branched from an earlier message', { exact: true }).waitFor()
  assert.equal(desktop.url(), source)
  assert.equal(await prompt(desktop).inputValue(), 'Keep the folder picker visible')
  assert(await desktop.getByText('Hello Keep the folder picker visible', { exact: true }).isHidden())
  await screenshot(desktop, 'branch-draft-desktop')

  await pane.getByRole('button', { name: 'Main', exact: true }).last().click()
  await desktop.getByRole('region', { name: 'Branch preview' }).waitFor()
  await desktop.getByText('Hello Keep the folder picker visible', { exact: true }).waitFor()
  await desktop.getByRole('button', { name: 'Dismiss', exact: true }).click()
  await desktop.getByText('Branched from an earlier message', { exact: true }).waitFor()
  assert(await desktop.getByText('Hello Keep the folder picker visible', { exact: true }).isHidden())
  assert.equal(await prompt(desktop).inputValue(), 'Keep the folder picker visible')
  assert.equal(desktop.url(), source)

  await send(desktop, 'Check the mobile layout')
  await desktop.getByText('Hello Check the mobile layout', { exact: true }).waitFor()
  await mobile.goto(source)
  await mobile.getByText('Hello Check the mobile layout', { exact: true }).waitFor()
  await prompt(mobile).fill('Keep this unsent')
  await mobile.getByRole('button', { name: 'View branches' }).click()
  const sheet = mobile.getByRole('dialog', { name: 'Branches' })
  await sheet.waitFor()
  await screenshot(mobile, 'branches-sheet-mobile')
  await sheet.getByRole('button', { name: 'Main', exact: true }).last().click()
  await mobile.getByText('Hello Keep the folder picker visible', { exact: true }).waitFor()
  await mobile.getByRole('button', { name: 'Dismiss', exact: true }).click()
  await mobile.getByText('Hello Check the mobile layout', { exact: true }).waitFor()
  assert.equal(await prompt(mobile).inputValue(), 'Keep this unsent')
  assert.equal(mobile.url(), source)

  await mobile.getByRole('button', { name: 'View branches' }).click()
  await sheet.getByRole('button', { name: 'Main', exact: true }).last().click()
  await mobile.getByRole('button', { name: 'Continue here', exact: true }).click()
  await mobile.getByText('Hello Keep the folder picker visible', { exact: true }).waitFor()
  await mobile.getByText('Branched', { exact: true }).waitFor()
  assert.equal(mobile.url(), source)
  assert.equal(await prompt(mobile).inputValue(), 'Keep this unsent')
  assert(await sheet.isHidden(), 'branch creation must not open the mobile sheet')
  await screenshot(mobile, 'branch-draft-mobile')

  await mobile.getByRole('button', { name: 'Response actions' }).filter({ hasText: 'Hello Explore the shared project' }).click()
  await mobile.getByRole('button', { name: 'Branch', exact: true }).waitFor()
  assert.equal(await mobile.getByRole('button', { name: 'Fork', exact: true }).count(), 0)
  await mobile.keyboard.press('Escape')
  await send(mobile, 'hold')
  await host.waitFor(() => host.heard.includes('hold'))
  const historicalPrompt = mobile.getByRole('button', { name: 'Prompt actions' }).filter({ hasText: 'Keep the folder picker visible' })
  await historicalPrompt.click()
  await mobile.getByRole('button', { name: 'Branch', exact: true }).click()
  await mobile.getByRole('alert').filter({ hasText: 'Wait for the current response to finish' }).waitFor()
  assert.equal(mobile.url(), source)
  assert(await mobile.getByRole('button', { name: 'Stop', exact: true }).isVisible(), 'Branch must not implicitly stop Pi')
  await historicalPrompt.click()
  await mobile.getByRole('button', { name: 'Fork', exact: true }).click()
  await mobile.waitForURL(url => url.href !== source && /sessions\/(?!new)[a-z0-9-]+$/.test(url.pathname))
  await mobile.getByText('Forked', { exact: true }).waitFor()
  assert.equal(await prompt(mobile).inputValue(), 'Keep the folder picker visible')
  assert(await mobile.getByText('Hello Keep the folder picker visible', { exact: true }).isHidden())
  await screenshot(mobile, 'fork-draft-mobile')
  assert.deepEqual(host.heard, ['Explore the shared project', 'Keep the folder picker visible', 'Check the mobile layout', 'hold'])
  await desktop.goto(source)
  await desktop.getByText('Hello Keep the folder picker visible', { exact: true }).waitFor()
  assert(await desktop.getByRole('button', { name: 'Stop', exact: true }).isHidden())
  assert.deepEqual(errors, [])
  console.log('PASS: Pi-backed same-ID branch, responsive tree and preview, draft-preserving dismissal, explicit Continue here, and native running Fork into an unsent new session')
} catch (error) {
  console.error(host.logs)
  throw error
} finally {
  await browser?.close()
  await host.dispose()
}
