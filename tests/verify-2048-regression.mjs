/** 回归验证：2048 方向键不再撑大棋盘，且旧的错误存档能自愈 */
import { chromium } from 'playwright-core'
import { parseIntent } from '../src/engine/intent.js'
import { generateApp } from '../src/engine/generator.js'

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const ORIGIN = 'http://localhost:5173/'

const spec = parseIntent('写一个 2048 小游戏')
const { html } = generateApp(spec)
function hash(s) { let h = 0; for (let i = 0; i < String(s).length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h).toString(36).slice(0, 6) }
const KEY = 'prism_game_' + hash(spec.title)

const browser = await chromium.launch({ executablePath: EDGE, headless: true })
const ctx = await browser.newContext()
const errors = []

let pass = 0, fail = 0
function check(name, ok, detail = '') {
  ok ? pass++ : fail++
  console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ' — ' + detail : ''}`)
}

/** 每个用例用全新 page，避免 setContent 重复声明全局 const */
async function loadGame(seedState) {
  const page = await ctx.newPage()
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message))
  page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()) })
  await page.goto(ORIGIN, { waitUntil: 'domcontentloaded' })
  if (seedState) await page.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [KEY, seedState])
  await page.setContent(html, { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(80) // 等待内联脚本初始化，避免键盘事件早于绑定
  return page
}

// ---- 用例 1：确定棋盘，按 ↓ 后仍为 16 格，且左上角方块落到底行 ----
const seed = Array(16).fill(0); seed[0] = 2
let page = await loadGame({ b: seed, s: 0, best: 0 })

let cells = await page.locator('.cell').count()
check('初始棋盘 16 格', cells === 16, `实际 ${cells} 格`)

await page.keyboard.press('ArrowDown')
await page.waitForTimeout(100)
cells = await page.locator('.cell').count()
check('按 ↓ 后仍为 16 格', cells === 16, `实际 ${cells} 格`)

const bottomRow = await page.evaluate(() => {
  const c = [...document.querySelectorAll('.cell')]
  return [12, 13, 14, 15].map(i => c[i]?.textContent.trim() || '')
})
check('左上角方块移到底行', bottomRow.includes('2'), `底行内容 ${JSON.stringify(bottomRow)}`)

const stored = await page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY)
check('存档棋盘长度未被撑大', Array.isArray(stored?.b) && stored.b.length === 16, `实际 ${stored?.b?.length}`)

for (const key of ['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'ArrowRight']) {
  await page.keyboard.press(key)
}
await page.waitForTimeout(150)
cells = await page.locator('.cell').count()
check('连续方向键后仍为 16 格', cells === 16, `实际 ${cells} 格`)
await page.close()

// ---- 用例 2：旧版错误存档（28 格）能自愈 ----
const bad = Array(28).fill(0); bad[0] = 2
page = await loadGame({ b: bad, s: 4, best: 4 })
cells = await page.locator('.cell').count()
check('旧 28 格存档加载后自愈为 16 格', cells === 16, `实际 ${cells} 格`)
await page.close()

// ---- 用例 3：右移合并方向正确 ----
const rowSeed = Array(16).fill(0); rowSeed[12] = 2; rowSeed[13] = 2; rowSeed[14] = 2
page = await loadGame({ b: rowSeed, s: 0, best: 0 })
await page.keyboard.press('ArrowRight')
const rowResult = await page.evaluate(() => [...document.querySelectorAll('.cell')].slice(12, 16).map(c => c.textContent.trim()))
check('右移合并方向正确 [2,2,2]→[2,4]', JSON.stringify(rowResult) === JSON.stringify(['', '', '2', '4']), `实际 ${JSON.stringify(rowResult)}`)
await page.close()

check('无 JS 运行时报错', errors.length === 0, errors.join(' | ') || '无')

await browser.close()
console.log(`\n结果: ${pass} 通过 / ${fail} 失败`)
process.exit(fail ? 1 : 0)
