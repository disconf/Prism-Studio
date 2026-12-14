/** 用系统 Edge 截图验证 UI 渲染与生成流程 */
import { chromium } from 'playwright-core'

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const BASE = 'http://localhost:5173/'

const browser = await chromium.launch({ executablePath: EDGE, headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })

const errors = []
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()) })
page.on('pageerror', e => errors.push('pageerror: ' + e.message))

await page.goto(BASE, { waitUntil: 'networkidle' })
await page.waitForTimeout(600)
await page.screenshot({ path: 'tests/shot-1-welcome.png' })
console.log('✓ 欢迎页截图')

// 点击第一个示例「任务待办清单」
const chip = page.locator('.example-chip').first()
await chip.click()
// 等待生成流水线完成
await page.waitForSelector('.preview-frame', { timeout: 15000 })
await page.waitForTimeout(1200)
await page.screenshot({ path: 'tests/shot-2-generated.png' })
console.log('✓ 生成结果截图')

// 读取 iframe 内容，验证应用真实渲染
const frame = page.frameLocator('.preview-frame')
const taskCount = await frame.locator('.task').count()
const title = await frame.locator('.brand').first().innerText()
console.log(`  预览应用标题: ${title} | 任务卡片数: ${taskCount}`)

// 在 iframe 里添加一个任务，验证真实交互 + 持久化
await frame.locator('#new').fill('自动化测试添加的任务')
await frame.locator('#add').click()
await page.waitForTimeout(300)
const taskCount2 = await frame.locator('.task').count()
console.log(`  交互测试: 添加后任务数 ${taskCount} -> ${taskCount2}`)

// 切换到代码视图
await page.getByRole('button', { name: /代码/ }).click()
await page.waitForTimeout(300)
await page.screenshot({ path: 'tests/shot-3-code.png' })
console.log('✓ 代码视图截图')

// 迭代修改测试
await page.locator('.chat-input-wrap textarea').fill('改成绿色主题')
await page.locator('.send-btn').click()
await page.waitForTimeout(3000)
await page.getByRole('button', { name: /预览/ }).last().click()
await page.waitForTimeout(500)
await page.screenshot({ path: 'tests/shot-4-iteration.png' })
const versions = await page.evaluate(() => JSON.parse(localStorage.getItem('prism_studio_v1')).projects[0].versions.length)
console.log(`✓ 迭代完成，版本数: ${versions}`)

console.log('\n浏览器错误:', errors.length ? errors : '无')
await browser.close()
process.exit(errors.length ? 1 : 0)
