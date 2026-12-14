/** 引擎自检：验证所有模板能生成合法 HTML 且包含关键交互/持久化逻辑 */
import { parseIntent } from '../src/engine/intent.js'
import { generateApp } from '../src/engine/generator.js'
import { THEMES } from '../src/engine/intent.js'

const cases = [
  '做一个任务待办清单，蓝色主题',
  '生成一个 SaaS 产品官网，带定价和订阅',
  '帮我做一个数据看板，展示收入和趋势',
  '做一个记账本，能统计分类支出',
  '写一个 2048 小游戏',
  '做一个番茄钟专注工具',
  '生成一个聊天应用演示',
  '做一个管理后台，能增删改查客户数据',
  '做一个笔记应用',
  '做一个习惯打卡应用',
  '做一个计算器',
]

let pass = 0, fail = 0
for (const prompt of cases) {
  try {
    const spec = parseIntent(prompt)
    const { html, meta } = generateApp(spec)
    const checks = {
      doctype: /^<!DOCTYPE html>/i.test(html),
      closed: /<\/html>\s*$/.test(html.trim()),
      storage: html.includes('localStorage'),
      script: html.includes('<script>') && html.includes('<\/script>'),
      style: html.includes('<style>'),
      interactive: /onclick|addEventListener|onkeydown/.test(html),
      titled: html.includes('<title>') && meta.title.length > 0,
    }
    const failed = Object.entries(checks).filter(([, v]) => !v).map(([k]) => k)
    if (failed.length) {
      console.log(`✗ [${meta.type}] ${prompt} -> 失败: ${failed.join(', ')}`)
      fail++
    } else {
      console.log(`✓ [${meta.type.padEnd(10)}] ${prompt.padEnd(28)} ${meta.lines}行 ${(meta.bytes/1024).toFixed(1)}KB`)
      pass++
    }
  } catch (e) {
    console.log(`✗ ${prompt} -> 异常: ${e.message}`)
    fail++
  }
}
console.log(`\n结果: ${pass} 通过 / ${fail} 失败`)
process.exit(fail ? 1 : 0)
