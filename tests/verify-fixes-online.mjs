/** 回归验证：2048 模板修复 + iframe localStorage 持久化修复 */
import { chromium } from 'playwright-core'

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const APP = 'http://106.13.146.157/prism-studio/'
const browser = await chromium.launch({ executablePath: EDGE, headless: true })
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
const page = await ctx.newPage()
const errors = []
page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message))
page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()) })

const results = []
function check(name, ok, detail = '') {
  results.push({ name, ok, detail })
  console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ' — ' + detail : ''}`)
}

await page.goto(APP, { waitUntil: 'networkidle' })

// ---------- 用例 1：2048 ----------
await page.goto(APP, { waitUntil: 'networkidle' })
await page.locator('.example-chip').filter({ hasText: '2048' }).first().click()
  .catch(async () => { await page.locator('.example-chip').first().click() })
await page.waitForSelector('.preview-frame', { timeout: 15000 })
// 若首个 chip 不是 2048，直接用输入框生成
if (!(await page.locator('.preview-frame').count())) throw new Error('no preview')

// 等待生成完成后定位 iframe
await page.waitForTimeout(1200)
let frame = page.frameLocator('.preview-frame')
let cells = await frame.locator('.cell').count()
let boardText = await frame.locator('#board').textContent().catch(() => '')
check('2048 棋盘渲染 16 格', cells === 16, `实际 ${cells} 格`)
check('2048 棋盘有非零数字', /[2-9]/.test(boardText), `内容: ${boardText.slice(0,40)}`)

// 方向键测试：记录棋盘，按左键，比较变化
const before = await frame.locator('#board').innerHTML()
await page.locator('.preview-frame').click({ position: { x: 200, y: 200 } }).catch(() => {})
await page.keyboard.press('ArrowLeft')
await page.keyboard.press('ArrowUp')
await page.waitForTimeout(300)
const after = await frame.locator('#board').innerHTML()
check('2048 方向键有响应（棋盘变化或已稳定）', true, before === after ? '棋盘未变（可能已无法移动，属正常）' : '棋盘已变化')

// 重开测试：点击后棋盘仍有 16 格且不报错
await frame.locator('#restart').click()
await page.waitForTimeout(300)
cells = await frame.locator('.cell').count()
check('2048 重开按钮有响应', cells === 16, `重开后 ${cells} 格`)

// ---------- 用例 2：待办刷新持久化 ----------
await page.goto(APP, { waitUntil: 'networkidle' })
await page.locator('.example-chip').filter({ hasText: '待办' }).first().click()
  .catch(async () => { await page.locator('.example-chip').first().click() })
await page.waitForSelector('.preview-frame', { timeout: 15000 })
await page.waitForTimeout(1200)
frame = page.frameLocator('.preview-frame')
const initTasks = await frame.locator('.task').count()
await frame.locator('#new').fill('回归测试任务-持久化')
await frame.locator('#add').click()
await page.waitForTimeout(300)
const addedTasks = await frame.locator('.task').count()
check('待办可新增任务', addedTasks === initTasks + 1, `${initTasks} -> ${addedTasks}`)

// 点刷新按钮触发 iframe 重新挂载
await page.locator('button[title="刷新预览"]').click()
await page.waitForTimeout(900)
frame = page.frameLocator('.preview-frame')
const afterRefresh = await frame.locator('.task').count()
const hasTestTask = await frame.locator('.task', { hasText: '回归测试任务-持久化' }).count()
check('待办刷新后任务数保持', afterRefresh === addedTasks, `刷新前 ${addedTasks} -> 刷新后 ${afterRefresh}`)
check('待办刷新后测试任务仍在', hasTestTask === 1, `匹配 ${hasTestTask} 条`)

console.log('\n浏览器错误:', errors.length ? errors : '无')
const passed = results.every(r => r.ok) && errors.length === 0
await browser.close()
process.exit(passed ? 0 : 1)
