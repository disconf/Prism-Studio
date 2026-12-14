/** 端到端验证服务器部署：页面加载 + 生成应用 + iframe 交互 */
import { chromium } from 'playwright-core'

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const URL = 'http://106.13.146.157/prism-studio/'

const browser = await chromium.launch({ executablePath: EDGE, headless: true })
const page = await browser.newPage({ viewport: { width: 1366, height: 850 } })
const errors = []
page.on('pageerror', e => errors.push(e.message))
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })

await page.goto(URL, { waitUntil: 'networkidle', timeout: 30000 })
await page.waitForSelector('.welcome', { timeout: 10000 })
console.log('✓ 页面加载，欢迎页渲染')

await page.locator('.example-chip').first().click()
await page.waitForSelector('.preview-frame', { timeout: 15000 })
await page.waitForTimeout(1000)
const frame = page.frameLocator('.preview-frame')
const n1 = await frame.locator('.task').count()
await frame.locator('#new').fill('服务器部署验证任务')
await frame.locator('#add').click()
await page.waitForTimeout(300)
const n2 = await frame.locator('.task').count()
console.log(`✓ 生成应用并交互：任务 ${n1} -> ${n2}`)

await page.screenshot({ path: 'tests/shot-server-deployed.png' })
console.log('✓ 截图完成')
console.log('浏览器错误:', errors.length ? errors : '无')
await browser.close()
process.exit(errors.length || n2 <= n1 ? 1 : 0)
