import React from 'react'
import { TYPE_LABELS } from '../engine/generator.js'

const TYPE_ICONS = {
  todo: '✓', dashboard: '▥', landing: '◈', notes: '✎', expense: '¥', habit: '✦',
  gallery: '▦', crud: '▤', chat: '◉', game: '🎮', calculator: '⌗', timer: '⏱',
}

export default function Sidebar({ projects, activeId, onSelect, onNew, onDelete, themeMap }) {
  return (
    <aside className="sidebar">
      <div className="side-head">
        <div className="logo">
          <span className="logo-mark">◭</span>
          <span className="logo-text">Prism<span>Studio</span></span>
        </div>
        <button className="icon-btn new-proj" onClick={onNew} title="新建应用">＋</button>
      </div>

      <button className="new-app-btn" onClick={onNew}>
        <span>＋</span> 新建应用
      </button>

      <div className="side-section-title">我的项目 <span className="count">{projects.length}</span></div>
      <div className="project-list">
        {projects.length === 0 && (
          <div className="side-empty">
            <div className="side-empty-icon">◭</div>
            还没有项目<br /><span>输入想法，创建第一个应用</span>
          </div>
        )}
        {projects.map(p => (
          <div key={p.id} className={`project-item ${p.id === activeId ? 'active' : ''}`} onClick={() => onSelect(p.id)}>
            <span className="proj-icon" style={{ background: themeMap[p.theme]?.glow, color: themeMap[p.theme]?.primary }}>
              {TYPE_ICONS[p.type] || '◆'}
            </span>
            <div className="proj-info">
              <div className="proj-title">{p.title}</div>
              <div className="proj-meta">{TYPE_LABELS[p.type] || '应用'} · {p.versions.length} 个版本</div>
            </div>
            <button className="proj-del" title="删除项目" onClick={e => { e.stopPropagation(); onDelete(p.id) }}>✕</button>
          </div>
        ))}
      </div>

      <div className="side-footer">
        <div className="footer-badge"><span className="dot" /> 本地运行 · 数据不上传</div>
        <div className="footer-ver">Prism Studio v1.0 · Atoms Demo</div>
      </div>
    </aside>
  )
}
