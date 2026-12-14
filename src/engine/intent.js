/**
 * intent.js —— 意图解析引擎
 * 把用户的自然语言需求解析为结构化的「应用规格」(spec)
 * 纯确定性规则，无外部依赖，保证开箱即用与可解释性。
 */

// 应用类型关键词表（中文 + 英文），命中越多置信度越高
const TYPE_KEYWORDS = {
  todo: ['待办', 'todo', '任务', 'task', '清单', 'checklist', '计划表', '打卡清单'],
  dashboard: ['看板', '仪表盘', 'dashboard', '数据面板', '数据大屏', '统计面板', 'analytics', 'metrics', '报表'],
  landing: ['官网', '落地页', 'landing', '首页', '介绍页', '营销页', '产品页', '网站'],
  notes: ['笔记', 'notes', '知识库', 'wiki', '文档', '记事', 'memo', '日记'],
  expense: ['记账', '账本', '费用', 'expense', '财务', '收支', '花销', '预算', 'invoice'],
  habit: ['习惯', 'habit', '打卡', '自律', '签到'],
  gallery: ['画廊', 'gallery', '作品集', '相册', '图片展示', 'portfolio', '展览'],
  crud: ['管理', 'admin', 'crud', '后台', '库存', '客户管理', '订单', '员工', '增删改查', '表格'],
  chat: ['聊天', 'chat', '对话', '消息', 'im', '客服'],
  game: ['游戏', 'game', '小游戏', '贪吃蛇', '猜数字', '2048', '趣味'],
  calculator: ['计算器', 'calculator', '计算', '换算', '汇率'],
  timer: ['番茄钟', '计时', 'timer', '倒计时', 'pomodoro', '专注'],
}

// 主题关键词
const THEME_KEYWORDS = {
  violet: ['紫色', '紫', 'violet', 'purple', '梦幻'],
  ocean: ['蓝色', '蓝', 'ocean', 'blue', '海洋', '科技'],
  emerald: ['绿色', '绿', 'emerald', 'green', '清新', '环保'],
  sunset: ['橙色', '橙', 'sunset', 'orange', '日落', '暖色'],
  rose: ['粉色', '粉', 'rose', 'pink', '浪漫'],
  midnight: ['深色', '暗色', '黑色', 'dark', 'midnight', '极客', '赛博'],
}

// 功能关键词
const FEATURE_KEYWORDS = {
  auth: ['登录', '注册', 'login', 'auth', '账号', '用户系统'],
  database: ['数据库', '存储', '持久化', 'database', '保存数据', 'localstorage'],
  payment: ['支付', '付款', 'stripe', '收银', '订阅', '收费'],
  chart: ['图表', '曲线', '柱状图', 'chart', '可视化', '趋势'],
  search: ['搜索', '筛选', 'search', 'filter', '过滤'],
  darkmode: ['暗黑模式', '深色模式', '切换主题', 'dark mode', '夜间模式'],
  export: ['导出', '下载', 'export', 'csv', 'json'],
  drag: ['拖拽', 'drag', '排序'],
  ai: ['ai', '智能', 'gpt', '大模型', 'llm'],
}

// 每个类型的默认配方：标题、功能清单、数据实体
const RECIPES = {
  todo: {
    title: 'Flow Tasks · 任务流',
    features: ['任务增删改查', '状态切换与筛选', '优先级标签', '进度统计', '本地持久化'],
    entity: '任务',
  },
  dashboard: {
    title: 'Insight Board · 数据看板',
    features: ['核心指标卡', '趋势折线图', '分类柱状图', '时间范围切换', '实时数据模拟'],
    entity: '指标',
  },
  landing: {
    title: 'Nova · 产品官网',
    features: ['Hero 首屏', '特性展示', '定价方案', 'FAQ 折叠', '邮箱订阅收集'],
    entity: '订阅',
  },
  notes: {
    title: 'Inkwell · 笔记空间',
    features: ['笔记 CRUD', '标签分类', '全文搜索', 'Markdown 预览', '自动保存'],
    entity: '笔记',
  },
  expense: {
    title: 'Ledger · 轻量记账',
    features: ['收支记录', '分类统计', '预算进度', '图表分析', '本地持久化'],
    entity: '账单',
  },
  habit: {
    title: 'Ritual · 习惯养成',
    features: ['习惯打卡', '连续天数统计', '周历热力图', '完成率', '本地持久化'],
    entity: '习惯',
  },
  gallery: {
    title: 'Palette · 作品画廊',
    features: ['作品卡片网格', '分类筛选', '灯箱大图', '点赞收藏', '本地持久化'],
    entity: '作品',
  },
  crud: {
    title: 'DataDesk · 管理后台',
    features: ['数据表格', '新增/编辑/删除', '搜索与筛选', '分页', '本地持久化'],
    entity: '记录',
  },
  chat: {
    title: 'Echo · 对话空间',
    features: ['消息收发', '多会话列表', '自动回复模拟', '表情快捷输入', '本地持久化'],
    entity: '消息',
  },
  game: {
    title: 'Playground · 小游戏',
    features: ['游戏主界面', '计分与计时', '难度选择', '最高分记录', '重开与音效'],
    entity: '游戏',
  },
  calculator: {
    title: 'Calc · 计算工具',
    features: ['表达式计算', '计算历史', '一键复制', '键盘支持', '本地持久化'],
    entity: '计算',
  },
  timer: {
    title: 'Focus · 专注番茄钟',
    features: ['倒计时环', '开始/暂停/重置', '时长预设', '完成统计', '本地持久化'],
    entity: '专注',
  },
}

export const THEMES = {
  violet: { primary: '#7c5cff', secondary: '#a78bfa', glow: 'rgba(124,92,255,.35)', label: '星云紫' },
  ocean: { primary: '#2563eb', secondary: '#38bdf8', glow: 'rgba(37,99,235,.35)', label: '深海蓝' },
  emerald: { primary: '#059669', secondary: '#34d399', glow: 'rgba(5,150,105,.35)', label: '翡翠绿' },
  sunset: { primary: '#ea580c', secondary: '#fbbf24', glow: 'rgba(234,88,12,.35)', label: '日落橙' },
  rose: { primary: '#e11d48', secondary: '#fb7185', glow: 'rgba(225,29,72,.35)', label: '玫红' },
  midnight: { primary: '#22d3ee', secondary: '#818cf8', glow: 'rgba(34,211,238,.3)', label: '午夜青' },
}

function countHits(text, words) {
  const lower = String(text || '').toLowerCase()
  return words.reduce((n, w) => n + (lower.includes(String(w).toLowerCase()) ? 1 : 0), 0)
}

/** 提取标题：优先引号内容，其次「做一个/生成/名为 XXX」句式 */
function extractTitle(prompt, type) {
  const quoted = prompt.match(/[「"“'《]([^」"”'》]{2,30})[」"”'》]/)
  if (quoted) return quoted[1]
  const named = prompt.match(/(?:名为|叫做|叫|名称是|title\s*[:：])\s*([^\s，,。；;]{2,24})/i)
  if (named) return named[1]
  const make = prompt.match(/(?:做一个|生成一个|做一个|做一个|做|生成|建一个|搭建|写一个|开发)\s*(?:一个)?\s*([^\s，,。；;]{2,20})/)
  if (make && make[1] && !Object.values(RECIPES).some(r => r.title.includes(make[1]))) return make[1]
  return RECIPES[type].title
}

/**
 * 解析用户输入 -> spec
 * @param {string} prompt 用户需求
 * @param {object} overrides 手动覆盖（如 UI 上选择的主题/类型）
 */
export function parseIntent(prompt, overrides = {}) {
  const text = (prompt || '').trim()

  // 类型识别
  let best = 'crud'
  let bestScore = 0
  for (const [type, words] of Object.entries(TYPE_KEYWORDS)) {
    const score = countHits(text, words)
    if (score > bestScore) { bestScore = score; best = type }
  }
  // 无明确命中时，根据一些泛化词判断
  if (bestScore === 0) {
    if (/网站|网页|页面|web|app|应用|工具/i.test(text)) best = 'landing'
    else if (/管理|系统|平台/i.test(text)) best = 'crud'
  }

  // 主题识别
  let theme = 'violet'
  let themeScore = 0
  for (const [key, words] of Object.entries(THEME_KEYWORDS)) {
    const score = countHits(text, words)
    if (score > themeScore) { themeScore = score; theme = key }
  }

  // 功能识别
  const features = []
  for (const [key, words] of Object.entries(FEATURE_KEYWORDS)) {
    if (countHits(text, words) > 0) features.push(key)
  }

  const recipe = RECIPES[best]
  const type = overrides.type || best
  const finalRecipe = RECIPES[type] || RECIPES.crud

  return {
    type,
    title: overrides.title || extractTitle(text, type),
    theme: overrides.theme || theme,
    features: [...new Set([...finalRecipe.features, ...features.map(f => FEATURE_LABELS[f]).filter(Boolean)])],
    featureFlags: features,
    entity: finalRecipe.entity,
    prompt: text,
    intentConfidence: bestScore,
    summary: finalRecipe.features.slice(0, 3).join('、'),
  }
}

const FEATURE_LABELS = {
  auth: '用户系统', database: '数据持久化', payment: '订阅支付', chart: '数据可视化',
  search: '搜索筛选', darkmode: '暗黑模式', export: '导出功能', drag: '拖拽排序', ai: 'AI 能力',
}

/** 把迭代修改指令应用到 spec（follow-up 对话） */
export function applyFollowUp(spec, instruction) {
  const text = (instruction || '').toLowerCase()
  const next = { ...spec, featureFlags: [...(spec.featureFlags || [])], features: [...spec.features] }

  // 主题切换
  for (const [key, words] of Object.entries(THEME_KEYWORDS)) {
    if (words.some(w => text.includes(w.toLowerCase()))) { next.theme = key; break }
  }
  // 标题修改
  const rename = instruction.match(/(?:改名为|改叫|标题改成|名字改成|name\s*[:：])\s*([^\s，,。]{2,24})/i)
  if (rename) next.title = rename[1]
  // 功能开关
  const addMap = [
    [/加.*(?:搜索|筛选)/, 'search', '搜索筛选'],
    [/加.*(?:图|chart|可视化)/, 'chart', '数据可视化'],
    [/加.*(?:导出|下载)/, 'export', '导出功能'],
    [/(?:暗黑|深色|夜间)模式/, 'darkmode', '暗黑模式'],
    [/加.*(?:拖拽|排序)/, 'drag', '拖拽排序'],
  ]
  for (const [re, flag, label] of addMap) {
    if (re.test(text) && !next.featureFlags.includes(flag)) {
      next.featureFlags.push(flag); next.features.push(label)
    }
  }
  const removeMap = [
    [/去掉.*(?:搜索|筛选)/, 'search', '搜索筛选'],
    [/去掉.*(?:图|chart)/, 'chart', '数据可视化'],
    [/去掉.*(?:导出|下载)/, 'export', '导出功能'],
  ]
  for (const [re, flag, label] of removeMap) {
    if (re.test(text)) {
      next.featureFlags = next.featureFlags.filter(f => f !== flag)
      next.features = next.features.filter(f => f !== label)
    }
  }
  next.prompt = `${spec.prompt} → ${instruction}`
  next.iteration = (spec.iteration || 0) + 1
  return next
}

export { RECIPES, TYPE_KEYWORDS }
