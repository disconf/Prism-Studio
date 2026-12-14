/**
 * generator.js —— 应用生成总入口
 * 把结构化 spec 交给对应模板，产出可运行的 HTML 文档。
 * 所有模板均为确定性、自包含、无外部资源依赖。
 */
import * as productivity from './templates/productivity.js'
import * as business from './templates/business.js'
import * as misc from './templates/misc.js'
import * as game from './templates/game.js'
import { THEMES } from './intent.js'

const REGISTRY = {
  todo: productivity.todoApp,
  expense: productivity.expenseApp,
  notes: productivity.notesApp,
  habit: productivity.habitApp,
  dashboard: business.dashboardApp,
  landing: business.landingApp,
  crud: business.crudApp,
  chat: misc.chatApp,
  calculator: misc.calcApp,
  game: game.gameApp,
  timer: game.timerApp,
}

export const TYPE_LABELS = {
  todo: '任务管理', dashboard: '数据看板', landing: '官网落地页', notes: '笔记应用',
  expense: '记账理财', habit: '习惯打卡', gallery: '作品画廊', crud: '管理后台',
  chat: '聊天应用', game: '小游戏', calculator: '计算工具', timer: '番茄钟',
}

/** 主生成函数：spec -> { html, files, meta } */
export function generateApp(spec) {
  const theme = THEMES[spec.theme] || THEMES.violet
  const fullSpec = { ...spec, theme }
  const fn = REGISTRY[spec.type] || REGISTRY.crud
  const html = fn(fullSpec)
  return {
    html,
    meta: {
      type: spec.type,
      typeLabel: TYPE_LABELS[spec.type] || '应用',
      title: spec.title,
      theme: spec.theme,
      lines: html.split('\n').length,
      bytes: new Blob([html]).size,
      generatedAt: new Date().toISOString(),
    },
  }
}

/** 画廊类型复用 CRUD（卡片网格由 crud 提供表格，这里给个简化提示） */
export function isSupported(type) {
  return Boolean(REGISTRY[type])
}
