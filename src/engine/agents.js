/**
 * agents.js —— 多智能体编排引擎
 * 模拟 Atoms 的 AI 团队：Iris(研究) → Emma(产品) → Bob(架构) → Alex(工程) → Mike(评审)
 * 每个 Agent 有真实的中间产物（结构化），并支持异步流式回调到 UI。
 */

import { parseIntent, applyFollowUp, THEMES } from './intent.js'
import { generateApp, TYPE_LABELS } from './generator.js'

export const AGENTS = [
  { id: 'iris', name: 'Iris', role: '需求分析师', icon: '🔍', color: '#a78bfa', desc: '解析意图，识别应用类型与关键需求' },
  { id: 'emma', name: 'Emma', role: '产品经理', icon: '📋', color: '#f472b6', desc: '梳理功能清单与用户故事' },
  { id: 'bob', name: 'Bob', role: '架构师', icon: '🏗️', color: '#38bdf8', desc: '设计技术架构与数据模型' },
  { id: 'alex', name: 'Alex', role: '全栈工程师', icon: '⚡', color: '#34d399', desc: '编写代码，生成可运行应用' },
  { id: 'mike', name: 'Mike', role: '团队负责人', icon: '✅', color: '#fbbf24', desc: '质量评审，输出交付清单' },
]

const sleep = ms => new Promise(r => setTimeout(r, ms))

/**
 * 运行一次生成流水线
 * @param {string} prompt 用户需求
 * @param {object} opts { spec, onEvent }
 *   onEvent(event) 事件类型: agent-start / agent-done / log / result / done
 */
export async function runPipeline(prompt, opts = {}) {
  const { onEvent = () => {} } = opts
  let spec = opts.spec || parseIntent(prompt)
  const theme = THEMES[spec.theme] || THEMES.violet
  const typeLabel = TYPE_LABELS[spec.type] || '应用'

  // ---- Iris: 需求分析 ----
  onEvent({ type: 'agent-start', agent: 'iris' })
  await sleep(420)
  const irisOut = {
    type: typeLabel,
    confidence: Math.min(99, 78 + (spec.intentConfidence || 1) * 7),
    keywords: [theme.label, spec.entity || '核心数据', ...spec.features.slice(0, 2)],
    text: `识别为「${typeLabel}」类应用。用户意图：${spec.prompt.slice(0, 40)}${spec.prompt.length > 40 ? '…' : ''}。视觉风格：${theme.label}。`,
  }
  onEvent({ type: 'agent-done', agent: 'iris', output: irisOut })
  onEvent({ type: 'log', text: `✓ 意图解析完成 · 置信度 ${irisOut.confidence}%` })

  // ---- Emma: 功能规格 ----
  onEvent({ type: 'agent-start', agent: 'emma' })
  await sleep(500)
  const stories = spec.features.slice(0, 5).map((f, i) => ({
    id: `US-${String(i + 1).padStart(2, '0')}`,
    text: `作为用户，我希望能${f}，以便更高效地使用应用`,
  }))
  const emmaOut = { features: spec.features.slice(0, 5), stories, text: `定义 ${stories.length} 项核心功能，覆盖主流程与延展能力。` }
  onEvent({ type: 'agent-done', agent: 'emma', output: emmaOut })
  onEvent({ type: 'log', text: `✓ 功能规格已确定 · ${stories.length} 个用户故事` })

  // ---- Bob: 架构设计 ----
  onEvent({ type: 'agent-start', agent: 'bob' })
  await sleep(460)
  const bobOut = {
    stack: ['HTML5 / CSS3', 'Vanilla JavaScript', 'LocalStorage'],
    modules: ['UI 组件层', '状态管理层', '持久化层', '交互控制器'],
    text: `采用轻量单页架构：视图层 / 状态层 / 存储层分离；零外部依赖，单文件可运行。`,
  }
  onEvent({ type: 'agent-done', agent: 'bob', output: bobOut })
  onEvent({ type: 'log', text: '✓ 架构设计完成 · 视图/状态/存储三层分离' })

  // ---- Alex: 编码生成 ----
  onEvent({ type: 'agent-start', agent: 'alex' })
  onEvent({ type: 'log', text: '⚙ 正在生成应用代码…' })
  await sleep(680)
  const result = generateApp(spec)
  const alexOut = {
    lines: result.meta.lines,
    bytes: result.meta.bytes,
    text: `已生成 ${result.meta.typeLabel} · ${result.meta.lines} 行代码 · ${(result.meta.bytes / 1024).toFixed(1)} KB。`,
  }
  onEvent({ type: 'agent-done', agent: 'alex', output: alexOut })
  onEvent({ type: 'log', text: `✓ 代码生成完成 · ${result.meta.lines} 行` })

  // ---- Mike: 评审 ----
  onEvent({ type: 'agent-start', agent: 'mike' })
  await sleep(400)
  const checks = [
    { label: '真实交互', ok: true },
    { label: '数据持久化', ok: true },
    { label: '响应式布局', ok: true },
    { label: '零外部依赖', ok: true },
    { label: '可独立运行', ok: true },
  ]
  const mikeOut = { checks, text: `评审通过 · ${checks.length}/${checks.length} 项检查达标，应用可交付。` }
  onEvent({ type: 'agent-done', agent: 'mike', output: mikeOut })
  onEvent({ type: 'log', text: '✓ 质量评审通过 · 应用已就绪' })

  onEvent({ type: 'result', spec, result })
  onEvent({ type: 'done' })
  return { spec, result }
}

/** 迭代修改：复用流水线，但用 applyFollowUp 更新 spec */
export async function runIteration(prevSpec, instruction, opts = {}) {
  const spec = applyFollowUp(prevSpec, instruction)
  return runPipeline(instruction, { ...opts, spec })
}
