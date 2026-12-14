import React, { useState, useEffect, useRef, useCallback } from 'react'
import Sidebar from './components/Sidebar.jsx'
import AgentPipeline from './components/AgentPipeline.jsx'
import { parseIntent, THEMES } from './engine/intent.js'
import { runPipeline, runIteration } from './engine/agents.js'
import { generateApp, TYPE_LABELS } from './engine/generator.js'
import { loadDB, saveDB, createProject, addVersion, currentHTML } from './engine/store.js'
import { isLLMConfigured, generateWithLLM } from './engine/llm.js'

const EXAMPLES = [
  '做一个任务待办清单，蓝色主题',
  '生成一个 SaaS 产品官网，带定价和订阅',
  '帮我做一个数据看板，展示收入和趋势',
  '做一个记账本，能统计分类支出',
  '写一个 2048 小游戏',
  '做一个番茄钟专注工具',
  '生成一个聊天应用演示',
  '做一个管理后台，能增删改查客户数据',
]

const THEME_SWATCHES = Object.entries(THEMES).map(([k, v]) => ({ key: k, ...v }))

export default function App() {
  const [db, setDb] = useState(() => loadDB())
  const [activeId, setActiveId] = useState(null)
  const [prompt, setPrompt] = useState('')
  const [running, setRunning] = useState(false)
  const [agentState, setAgentState] = useState({})
  const [outputs, setOutputs] = useState({})
  const [logs, setLogs] = useState([])
  const [messages, setMessages] = useState([])
  const [previewTab, setPreviewTab] = useState('preview') // preview | code | history
  const [refreshKey, setRefreshKey] = useState(0)
  const [showSettings, setShowSettings] = useState(false)
  const [toast, setToast] = useState('')
  const genToken = useRef(0)
  const chatEndRef = useRef(null)
  const inputRef = useRef(null)

  const projects = db.projects
  const activeProject = projects.find(p => p.id === activeId) || null
  const activeHTML = activeProject ? currentHTML(activeProject) : ''
  const activeVersion = activeProject?.versions[activeProject.current]

  useEffect(() => { saveDB(db) }, [db])
  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages, agentState])
  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(''), 2200); return () => clearTimeout(t) } }, [toast])

  const notify = useCallback((m) => setToast(m), [])

  function newProject() {
    setActiveId(null)
    setMessages([])
    setAgentState({})
    setOutputs({})
    setLogs([])
    setPrompt('')
    setPreviewTab('preview')
    setTimeout(() => inputRef.current?.focus(), 50)
  }

  function selectProject(id) {
    const p = db.projects.find(x => x.id === id)
    if (!p) return
    setActiveId(id)
    setMessages([
      { role: 'user', text: p.prompt },
      { role: 'assistant', text: `已加载「${p.title}」· ${p.versions.length} 个版本。可以继续修改，或在右侧查看代码与历史版本。`, plain: true },
    ])
    setAgentState({}); setOutputs({}); setLogs([])
    setPreviewTab('preview')
  }

  function deleteProject(id) {
    setDb(d => ({ ...d, projects: d.projects.filter(p => p.id !== id) }))
    if (activeId === id) newProject()
    notify('项目已删除')
  }

  // 核心生成流程
  async function generate(text, { iteration = false } = {}) {
    const value = (text || prompt).trim()
    if (!value || running) return
    const token = ++genToken.current
    setRunning(true)
    setPrompt('')
    setAgentState({}); setOutputs({}); setLogs([])
    setMessages(m => [...m, { role: 'user', text: value }])

    const prevSpec = iteration && activeProject ? activeProject.spec : null
    const baseSpec = prevSpec ? { ...prevSpec } : parseIntent(value)
    const onEvent = (e) => {
      if (token !== genToken.current) return
      if (e.type === 'agent-start') setAgentState(s => ({ ...s, [e.agent]: 'running' }))
      else if (e.type === 'agent-done') {
        setAgentState(s => ({ ...s, [e.agent]: 'done' }))
        setOutputs(o => ({ ...o, [e.agent]: e.output }))
      } else if (e.type === 'log') setLogs(l => [...l, e.text])
    }

    try {
      let spec, result
      const settings = db.settings
      let llmUsed = false

      // 优先尝试真实 LLM（如已配置），失败自动回退本地引擎
      if (isLLMConfigured(settings) && !iteration) {
        onEvent({ type: 'log', text: '🌐 已连接大模型，正在生成…' })
        try {
          const html = await generateWithLLM(value, settings)
          spec = baseSpec
          result = { html, meta: { type: spec.type, typeLabel: TYPE_LABELS[spec.type] || '应用', title: spec.title, theme: spec.theme, lines: html.split('\n').length, bytes: new Blob([html]).size, generatedAt: new Date().toISOString() } }
          llmUsed = true
          onEvent({ type: 'log', text: '✓ 大模型生成完成' })
        } catch (err) {
          onEvent({ type: 'log', text: `⚠ 大模型调用失败，回退本地引擎：${err.message.slice(0, 40)}` })
        }
      }

      if (!llmUsed) {
        const out = iteration
          ? await runIteration(prevSpec, value, { onEvent })
          : await runPipeline(value, { onEvent, spec: baseSpec })
        spec = out.spec
        result = out.result
      }

      if (token !== genToken.current) return

      setDb(d => {
        if (iteration && activeProject) {
          return { ...d, projects: d.projects.map(p => p.id === activeId ? addVersion(p, spec, result, '迭代：' + value.slice(0, 16)) : p) }
        }
        const proj = createProject(spec, result)
        setActiveId(proj.id)
        return { ...d, projects: [proj, ...d.projects] }
      })

      setMessages(m => [...m, {
        role: 'assistant',
        text: llmUsed
          ? `应用已由大模型生成完毕。右侧预览可直接交互，数据保存在浏览器本地。`
          : `已完成「${spec.title}」！${spec.features.slice(0, 3).join('、')} 等功能均已实现，数据自动保存在本地。\n\n你可以继续说「改成绿色主题」「加个搜索功能」来迭代修改。`,
        plain: true,
        meta: result.meta,
      }])
      setPreviewTab('preview')
      notify('应用生成完成 ✨')
    } catch (err) {
      setMessages(m => [...m, { role: 'assistant', text: '生成过程出现错误：' + err.message, plain: true, error: true }])
    } finally {
      if (token === genToken.current) setRunning(false)
    }
  }

  function handleSubmit(e) {
    e?.preventDefault()
    // 有活动项目时，输入框内容视为迭代修改；无项目时视为新建
    generate(prompt, { iteration: Boolean(activeProject) })
  }

  function switchVersion(idx) {
    setDb(d => ({ ...d, projects: d.projects.map(p => p.id === activeId ? { ...p, current: idx } : p) }))
    setRefreshKey(k => k + 1)
    notify(`已切换到版本 v${idx + 1}`)
  }

  function downloadHTML() {
    if (!activeHTML) return
    const blob = new Blob([activeHTML], { type: 'text/html;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${(activeProject?.title || 'app').replace(/[^\w\u4e00-\u9fa5-]/g, '_')}.html`
    a.click()
    URL.revokeObjectURL(url)
    notify('HTML 文件已下载')
  }

  function copyCode() {
    if (!activeHTML) return
    navigator.clipboard.writeText(activeHTML).then(() => notify('代码已复制到剪贴板')).catch(() => notify('复制失败，请手动选择'))
  }

  function updateSettings(patch) {
    setDb(d => ({ ...d, settings: { ...d.settings, ...patch } }))
  }

  return (
    <div className="app-shell">
      <Sidebar
        projects={projects}
        activeId={activeId}
        onSelect={selectProject}
        onNew={newProject}
        onDelete={deleteProject}
        themeMap={THEMES}
      />

      <main className="workspace">
        {/* 对话区 */}
        <section className="chat-panel">
          <header className="chat-header">
            <div>
              <h1>{activeProject ? activeProject.title : '把想法变成应用'}</h1>
              <p>{activeProject ? `${TYPE_LABELS[activeProject.type] || '应用'} · AI 团队已为你生成可运行版本` : '描述你想要的应用，AI 团队会为你设计、编码并交付'}</p>
            </div>
            <button className="icon-btn" onClick={() => setShowSettings(true)} title="设置">⚙</button>
          </header>

          <div className="chat-messages">
            {messages.length === 0 && (
              <div className="welcome">
                <div className="welcome-orb">◭</div>
                <h2>你好，我是 Prism 的 AI 团队</h2>
                <p>一句话描述你的想法，我们会像真正的开发团队一样，<br />分析需求、设计架构、编写代码，交付一个可运行的应用。</p>
                <div className="example-title">试试这些想法</div>
                <div className="examples">
                  {EXAMPLES.map((ex, i) => (
                    <button key={i} className="example-chip" onClick={() => generate(ex)} disabled={running}>
                      <span className="chip-icon">{['✓', '◈', '▥', '¥', '🎮', '⏱', '◉', '▤'][i]}</span>{ex}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m, i) => (
              <div key={i} className={`message ${m.role}`}>
                <div className="msg-avatar">{m.role === 'user' ? '你' : '◭'}</div>
                <div className="msg-body">
                  <div className="msg-text">{m.text}</div>
                  {m.meta && <div className="msg-meta">{m.meta.typeLabel} · {m.meta.lines} 行 · {(m.meta.bytes / 1024).toFixed(1)} KB</div>}
                </div>
              </div>
            ))}

            <AgentPipeline agentState={agentState} outputs={outputs} logs={logs} running={running} />
            <div ref={chatEndRef} />
          </div>

          <form className="chat-input-wrap" onSubmit={handleSubmit}>
            <textarea
              ref={inputRef}
              value={prompt}
              onChange={e => setPrompt(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit() } }}
              placeholder={activeProject ? '继续修改，例如「改成绿色主题」「加个搜索功能」…' : '描述你想做的应用，例如：做一个带统计的待办清单…'}
              rows={2}
              disabled={running}
            />
            <div className="input-toolbar">
              <div className="theme-picker">
                <span className="tp-label">主题</span>
                {THEME_SWATCHES.map(t => (
                  <button
                    key={t.key}
                    className={`swatch ${prompt && false ? '' : ''}`}
                    style={{ background: `linear-gradient(135deg,${t.primary},${t.secondary})` }}
                    title={t.label}
                    onClick={() => setPrompt(p => (p ? p + ' ' : '') + (t.key === 'violet' ? '' : `，${t.label}主题`))}
                  />
                ))}
              </div>
              <button type="submit" className="send-btn" disabled={running || !prompt.trim()}>
                {running ? <span className="spinner" /> : '生成应用 ⚡'}
              </button>
            </div>
          </form>
        </section>

        {/* 预览区 */}
        <section className="preview-panel">
          <div className="preview-header">
            <div className="preview-tabs">
              <button className={previewTab === 'preview' ? 'active' : ''} onClick={() => setPreviewTab('preview')}>▣ 预览</button>
              <button className={previewTab === 'code' ? 'active' : ''} onClick={() => setPreviewTab('code')}>‹/› 代码</button>
              <button className={previewTab === 'history' ? 'active' : ''} onClick={() => setPreviewTab('history')}>◷ 版本</button>
            </div>
            <div className="preview-actions">
              {activeProject && (
                <>
                  <button className="icon-btn" onClick={() => setRefreshKey(k => k + 1)} title="刷新预览">↻</button>
                  <button className="icon-btn" onClick={copyCode} title="复制代码">⧉</button>
                  <button className="icon-btn" onClick={downloadHTML} title="下载 HTML">⇩</button>
                </>
              )}
              <span className="live-dot" title="实时预览"><span /> LIVE</span>
            </div>
          </div>

          <div className="preview-body">
            {!activeProject ? (
              <div className="preview-empty">
                <div className="preview-empty-art">
                  <div className="pea-window"><span /><span /><span /></div>
                  <div className="pea-cursor">↖</div>
                </div>
                <h3>应用预览将在这里显示</h3>
                <p>生成后可直接交互、查看代码、回滚版本</p>
              </div>
            ) : previewTab === 'preview' ? (
              <iframe
                key={`${activeProject.id}-${activeProject.current}-${refreshKey}`}
                title="应用预览"
                srcDoc={activeHTML}
                sandbox="allow-scripts allow-same-origin allow-forms allow-modals allow-popups"
                className="preview-frame"
              />
            ) : previewTab === 'code' ? (
              <div className="code-view">
                <div className="code-bar"><span>{activeProject.title}.html</span><span>{activeVersion?.meta?.lines || 0} 行</span></div>
                <pre><code>{activeHTML}</code></pre>
              </div>
            ) : (
              <div className="history-view">
                <h3>版本历史</h3>
                <p className="muted">每次生成或修改都会保存一个版本，可随时回滚。</p>
                {activeProject.versions.map((v, i) => (
                  <div key={v.id} className={`version-item ${i === activeProject.current ? 'current' : ''}`} onClick={() => switchVersion(i)}>
                    <div className="ver-dot" />
                    <div className="ver-info">
                      <div className="ver-title">v{i + 1} · {v.note}</div>
                      <div className="ver-meta">{new Date(v.at).toLocaleString('zh-CN')} · {v.meta.lines} 行</div>
                    </div>
                    {i === activeProject.current && <span className="ver-badge">当前</span>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>

      {showSettings && (
        <div className="modal-overlay" onClick={() => setShowSettings(false)}>
          <div className="settings-modal" onClick={e => e.stopPropagation()}>
            <div className="settings-head"><h2>⚙ 设置</h2><button className="icon-btn" onClick={() => setShowSettings(false)}>✕</button></div>
            <p className="settings-desc">默认使用内置本地引擎，零配置、离线可用。如需让大模型直接生成应用，可填入 OpenAI 兼容接口信息（可选）。</p>
            <label>API Base URL</label>
            <input value={db.settings.baseURL} onChange={e => updateSettings({ baseURL: e.target.value })} placeholder="https://api.openai.com/v1" />
            <label>API Key</label>
            <input type="password" value={db.settings.apiKey} onChange={e => updateSettings({ apiKey: e.target.value })} placeholder="sk-..." />
            <label>模型名称</label>
            <input value={db.settings.model} onChange={e => updateSettings({ model: e.target.value })} placeholder="gpt-4o-mini" />
            <div className="settings-status">
              <span className={isLLMConfigured(db.settings) ? 'on' : ''} />
              {isLLMConfigured(db.settings) ? '大模型已启用（失败自动回退本地引擎）' : '当前使用本地引擎'}
            </div>
            <button className="settings-close" onClick={() => setShowSettings(false)}>完成</button>
          </div>
        </div>
      )}

      {toast && <div className="app-toast">{toast}</div>}
    </div>
  )
}
