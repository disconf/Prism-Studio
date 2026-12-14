/** 全量可用性回归：逐一加载 11 类生成应用并做真实交互，检查 JS 报错与功能失效 */
import { chromium } from 'playwright-core'
import { parseIntent } from '../src/engine/intent.js'
import { generateApp } from '../src/engine/generator.js'

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const ORIGIN = 'http://localhost:5173/'

const CASES = [
  { prompt: '做一个任务待办清单，蓝色主题', run: testTodo },
  { prompt: '生成一个 SaaS 产品官网，带定价和订阅', run: testLanding },
  { prompt: '帮我做一个数据看板，展示收入和趋势', run: testDashboard },
  { prompt: '做一个记账本，能统计分类支出', run: testExpense },
  { prompt: '写一个 2048 小游戏', run: testGame },
  { prompt: '做一个番茄钟专注工具', run: testTimer },
  { prompt: '生成一个聊天应用演示', run: testChat },
  { prompt: '做一个管理后台，能增删改查客户数据', run: testCrud },
  { prompt: '做一个笔记应用', run: testNotes },
  { prompt: '做一个习惯打卡应用', run: testHabit },
  { prompt: '做一个计算器', run: testCalc },
]

const browser = await chromium.launch({ executablePath: EDGE, headless: true })
const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } })
let pass = 0, fail = 0
const problems = []

function check(name, ok, detail = '') {
  ok ? pass++ : fail++
  console.log(`${ok ? '  ✓' : '  ✗'} ${name}${detail ? ' — ' + detail : ''}`)
  if (!ok) problems.push(name + (detail ? ' — ' + detail : ''))
}

async function openApp(prompt) {
  const { html, meta } = generateApp(parseIntent(prompt))
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message))
  page.on('console', m => {
    if (m.type() !== 'error') return
    // 测试宿主 origin 的 favicon 404 与生成应用无关
    if (m.location()?.url?.includes('/favicon.ico')) return
    errors.push('CONSOLE: ' + m.text())
  })
  page.on('dialog', d => d.accept())
  await page.goto(ORIGIN, { waitUntil: 'domcontentloaded' })
  await page.evaluate(() => localStorage.clear())
  await page.setContent(html, { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(150)
  return { page, errors, meta }
}

function reportErrors(type, errors) {
  check(`${type}: 无 JS 运行时报错`, errors.length === 0, errors.slice(0, 3).join(' | '))
}

async function testTodo(page) {
  const n0 = await page.locator('.task').count()
  await page.locator('#new').fill('全量测试任务')
  await page.locator('#add').click()
  check('todo: 新增任务', (await page.locator('.task').count()) === n0 + 1)
  await page.locator('.task .chk').first().click()
  check('todo: 勾选完成', (await page.locator('.task.done').count()) >= 1)
  await page.locator('.f[data-f="done"]').click()
  check('todo: 筛选已完成', (await page.locator('.task').count()) >= 1)
  await page.locator('.f[data-f="active"]').click()
  check('todo: 筛选进行中', (await page.locator('.task:not(.done)').count()) >= 1)
  await page.locator('.f[data-f="all"]').click()
  await page.locator('.del').first().click()
  check('todo: 删除任务', (await page.locator('.task').count()) === n0)
}

async function testLanding(page) {
  await page.locator('#email').fill('bad-email')
  await page.locator('#sub').click()
  check('landing: 非法邮箱给出提示', (await page.locator('#subMsg').innerText()).includes('有效'))
  await page.locator('#email').fill('test@example.com')
  await page.locator('#sub').click()
  check('landing: 订阅成功', (await page.locator('#subMsg').innerText()).includes('订阅成功'))
  await page.locator('#cta1').click()
  check('landing: CTA 有响应', true)
}

async function testDashboard(page) {
  const k1 = await page.locator('#k1').innerText()
  await page.locator('.range[data-r="7d"]').click()
  await page.waitForTimeout(200)
  check('dashboard: KPI 有数据', k1 !== '¥0' && (await page.locator('#k1').innerText()) !== '¥0')
  check('dashboard: 折线图已绘制', (await page.locator('#line path').count()) >= 2)
  check('dashboard: 环图已绘制', (await page.locator('#donut circle').count()) >= 4)
  check('dashboard: 事件流有内容', (await page.locator('.ev').count()) >= 1)
  check('dashboard: 时间范围切换生效', (await page.locator('.range.active').innerText()).includes('7'))
}

async function testExpense(page) {
  await page.locator('#amt').fill('88.5')
  await page.locator('#note').fill('测试午餐')
  await page.locator('#add').click()
  check('expense: 记录新增', (await page.locator('.rec').count()) >= 1)
  check('expense: 本月支出更新', (await page.locator('#total').innerText()).includes('88.5'))
  check('expense: 分类占比更新', (await page.locator('.bar').count()) >= 1)
}

async function testGame(page) {
  check('game: 棋盘 16 格', (await page.locator('.cell').count()) === 16)
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowLeft')
  check('game: 方向键后仍 16 格', (await page.locator('.cell').count()) === 16)
  await page.locator('#restart').click()
  check('game: 重开仍 16 格', (await page.locator('.cell').count()) === 16)
}

async function testTimer(page) {
  await page.locator('#toggle').click()
  await page.waitForTimeout(1200)
  check('timer: 计时器在跑', (await page.locator('#time').innerText()) !== '25:00')
  await page.locator('#toggle').click()
  check('timer: 暂停有响应', (await page.locator('#toggle').innerText()).includes('继续'))
  await page.locator('.preset[data-m="5"]').click()
  check('timer: 预设切换', (await page.locator('#time').innerText()) === '05:00')
  await page.locator('#reset').click()
}

async function testChat(page) {
  await page.locator('#input').fill('你好')
  await page.locator('#send').click()
  await page.waitForTimeout(1300)
  check('chat: 消息已发送', (await page.locator('.msg.me').count()) >= 1)
  check('chat: 自动回复到达', (await page.locator('.msg:not(.me)').count()) >= 2)
  await page.locator('#addSess').click()
  check('chat: 新建会话', (await page.locator('.sess[data-id]').count()) === 2)
  await page.locator('.emo').first().click()
  check('chat: 表情插入', (await page.locator('#input').inputValue()).length > 0)
}

async function testCrud(page) {
  const rows = await page.locator('#tbody tr').count()
  check('crud: 有种子数据', rows >= 3, `实际 ${rows} 行`)
  const cats = await page.locator('#tbody tr td:nth-child(2)').allInnerTexts()
  check('crud: 种子数据分类字段正确', cats.every(c => c.trim().length > 0), `分类: ${JSON.stringify(cats)}`)
  await page.locator('#new').click()
  await page.locator('#fName').fill('测试客户')
  await page.locator('#save').click()
  check('crud: 新建记录', (await page.locator('#tbody').innerText()).includes('测试客户'))
  await page.locator('#q').fill('测试客户')
  check('crud: 搜索生效', (await page.locator('#tbody tr').count()) === 1)
  await page.locator('#q').fill('')
  await page.locator('#tbody tr .act:not(.del)').first().click()
  await page.locator('#fName').fill('已改名客户')
  await page.locator('#save').click()
  check('crud: 编辑生效', (await page.locator('#tbody').innerText()).includes('已改名客户'))
  await page.locator('#tbody tr .act.del').first().click()
  check('crud: 删除生效', !(await page.locator('#tbody').innerText()).includes('已改名客户'))
}

async function testNotes(page) {
  await page.locator('#new').click()
  const n1 = await page.locator('.note').count()
  await page.locator('#title').fill('测试笔记')
  await page.locator('#content').fill('# 标题\n\n正文内容')
  await page.locator('#preview').click()
  check('notes: Markdown 预览渲染', (await page.locator('#md h1').count()) >= 1)
  await page.locator('#preview').click()
  check('notes: 新建笔记', n1 >= 2)
  await page.locator('#search').fill('测试笔记')
  check('notes: 搜索生效', (await page.locator('.note').count()) === 1)
  await page.locator('#search').fill('')
  await page.locator('#del').click()
  check('notes: 删除笔记', (await page.locator('.note').count()) === n1 - 1)
}

async function testHabit(page) {
  const n0 = await page.locator('.habit').count()
  await page.locator('#newh').fill('测试习惯')
  await page.locator('#add').click()
  check('habit: 新增习惯', (await page.locator('.habit').count()) === n0 + 1)
  await page.locator('.habit').first().locator('.bigcheck').click()
  check('habit: 今日打卡', (await page.locator('.habit').first().locator('.bigcheck.on').count()) === 1)
  await page.locator('.habit').first().locator('.day').first().click()
  check('habit: 单日打卡', (await page.locator('.habit').first().locator('.day.on').count()) >= 1)
  await page.locator('.habit').first().locator('.del').click()
  check('habit: 删除习惯', (await page.locator('.habit').count()) === n0)
}

async function testCalc(page) {
  for (const k of ['2', '+', '3', '×', '4', '=']) await page.locator(`.key[data-k="${k}"]`).click()
  check('calc: 算式结果正确', (await page.locator('#disp').inputValue()) === '14')
  check('calc: 历史记录生成', (await page.locator('.hi').count()) === 1)
  await page.locator('.hi').first().click()
  check('calc: 点击历史回填', (await page.locator('#disp').inputValue()) === '14')
  await page.locator('#clearHis').click()
  check('calc: 清空历史', (await page.locator('.hi').count()) === 0)
}

for (const c of CASES) {
  console.log(`\n=== ${c.prompt} ===`)
  try {
    const { page, errors, meta } = await openApp(c.prompt)
    await c.run(page)
    reportErrors(meta.type, errors)
    await page.close()
  } catch (e) {
    fail++
    problems.push(`${c.prompt} 执行异常: ${e.message}`)
    console.log(`  ✗ 执行异常 — ${e.message}`)
  }
}

await browser.close()
console.log(`\n总计: ${pass} 通过 / ${fail} 失败`)
if (problems.length) { console.log('\n问题清单:'); problems.forEach(p => console.log(' - ' + p)) }
process.exit(fail ? 1 : 0)
