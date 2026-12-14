/** 验证各生成应用的数据在刷新/重新打开后仍然存在 */
import { chromium } from 'playwright-core'
import { parseIntent } from '../src/engine/intent.js'
import { generateApp } from '../src/engine/generator.js'

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const ORIGIN = 'http://localhost:5173/'
const MARK = 'PERSIST_MARK'

const CASES = [
  { name: 'todo', prompt: '做一个任务待办清单',
    act: async p => { await p.locator('#new').fill(MARK); await p.locator('#add').click() },
    verify: async p => (await p.locator('#list').innerText()).includes(MARK) },
  { name: 'notes', prompt: '做一个笔记应用',
    act: async p => { await p.locator('#new').click(); await p.locator('#title').fill(MARK); await p.locator('#title').dispatchEvent('input') },
    verify: async p => (await p.locator('#list').innerText()).includes(MARK) },
  { name: 'habit', prompt: '做一个习惯打卡应用',
    act: async p => { await p.locator('#newh').fill(MARK); await p.locator('#add').click() },
    verify: async p => (await p.locator('#list').innerText()).includes(MARK) },
  { name: 'expense', prompt: '做一个记账本',
    act: async p => { await p.locator('#amt').fill('66'); await p.locator('#note').fill(MARK); await p.locator('#add').click() },
    verify: async p => (await p.locator('#list').innerText()).includes(MARK) },
  { name: 'crud', prompt: '做一个管理后台',
    act: async p => { await p.locator('#new').click(); await p.locator('#fName').fill(MARK); await p.locator('#save').click() },
    verify: async p => (await p.locator('#tbody').innerText()).includes(MARK) },
  { name: 'chat', prompt: '生成一个聊天应用演示',
    act: async p => { await p.locator('#input').fill(MARK); await p.locator('#send').click(); await p.waitForTimeout(1200) },
    verify: async p => (await p.locator('#msgs').innerText()).includes(MARK) },
  { name: 'calculator', prompt: '做一个计算器',
    act: async p => { for (const k of ['7','+','8','=']) await p.locator(`.key[data-k="${k}"]`).click() },
    verify: async p => (await p.locator('#his').innerText()).includes('15') },
  { name: 'game', prompt: '写一个 2048 小游戏',
    act: async p => { await p.keyboard.press('ArrowDown') },
    verify: async p => {
      const b = await p.evaluate(() => JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => k.startsWith('prism_game_'))))?.b)
      return Array.isArray(b) && b.length === 16 && (await p.locator('.cell').count()) === 16
    } },
]

const browser = await chromium.launch({ executablePath: EDGE, headless: true })
const ctx = await browser.newContext()
let pass = 0, fail = 0

function check(name, ok, detail = '') {
  ok ? pass++ : fail++
  console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ' — ' + detail : ''}`)
}

for (const c of CASES) {
  const { html } = generateApp(parseIntent(c.prompt))
  // 首次打开并制造状态
  let page = await ctx.newPage()
  page.on('dialog', d => d.accept())
  await page.goto(ORIGIN, { waitUntil: 'domcontentloaded' })
  await page.evaluate(() => localStorage.clear())
  await page.setContent(html, { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(100)
  try {
    await c.act(page)
    await page.close()
    // 重新打开同一应用，状态应保留
    page = await ctx.newPage()
    page.on('dialog', d => d.accept())
    await page.goto(ORIGIN, { waitUntil: 'domcontentloaded' })
    await page.setContent(html, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(120)
    check(`${c.name}: 刷新后数据保留`, await c.verify(page))
  } catch (e) {
    check(`${c.name}: 刷新后数据保留`, false, e.message)
  }
  await page.close()
}

await browser.close()
console.log(`\n结果: ${pass} 通过 / ${fail} 失败`)
process.exit(fail ? 1 : 0)
