/**
 * store.js —— 工作台本地持久化（项目 + 版本历史 + 设置）
 * 使用 localStorage，带容量保护与版本迁移占位。
 */
const KEY = 'prism_studio_v1'

const DEFAULT = { projects: [], settings: { baseURL: '', apiKey: '', model: 'gpt-4o-mini' } }

export function loadDB() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return structuredClone(DEFAULT)
    const db = JSON.parse(raw)
    return { ...structuredClone(DEFAULT), ...db, settings: { ...DEFAULT.settings, ...(db.settings || {}) } }
  } catch {
    return structuredClone(DEFAULT)
  }
}

export function saveDB(db) {
  try {
    localStorage.setItem(KEY, JSON.stringify(db))
    return true
  } catch (e) {
    console.warn('存储失败（可能超出配额）', e)
    return false
  }
}

export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
}

/** 创建新项目 */
export function createProject(spec, result) {
  return {
    id: uid(),
    title: spec.title,
    type: spec.type,
    theme: spec.theme,
    prompt: spec.prompt,
    spec,
    versions: [{ id: uid(), html: result.html, meta: result.meta, at: Date.now(), note: '初始版本' }],
    current: 0,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  }
}

/** 给项目追加新版本（迭代修改） */
export function addVersion(project, spec, result, note = '迭代修改') {
  const versions = [...project.versions, { id: uid(), html: result.html, meta: result.meta, at: Date.now(), note }]
  return {
    ...project,
    spec,
    versions,
    current: versions.length - 1,
    updatedAt: Date.now(),
    title: spec.title,
  }
}

export function currentHTML(project) {
  return project.versions[project.current]?.html || ''
}
