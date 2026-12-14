/**
 * llm.js —— 可选的真实大模型接入（OpenAI 兼容接口）
 * 默认关闭，保证零配置开箱即用；用户在设置里填入 baseURL/key 后可启用，
 * 由 LLM 直接生成应用 HTML，失败时上层自动回退到本地模板引擎。
 */

const SYSTEM_PROMPT = `你是一个资深全栈工程师。根据用户要求生成一个单文件 HTML web 应用。
严格要求：
1. 只输出完整 HTML 代码（含 <!DOCTYPE html>），不要任何解释文字、不要 markdown 代码块。
2. 所有 CSS 和 JS 内联在文件中，不引用任何外部资源（CDN/字体/图片），保证离线可用。
3. 应用必须有真实交互，并用 localStorage 做数据持久化（命名空间前缀 prism_llm_）。
4. UI 现代美观，有清晰的视觉层级、卡片、按钮、响应式布局。
5. 使用中文界面文案。代码完整、可直接运行，不要省略或占位。`

export function isLLMConfigured(settings) {
  return Boolean(settings?.baseURL && settings?.apiKey)
}

/** 调用 OpenAI 兼容 chat completions，返回 HTML 字符串 */
export async function generateWithLLM(prompt, settings, { signal } = {}) {
  if (!isLLMConfigured(settings)) throw new Error('LLM 未配置')
  const base = settings.baseURL.replace(/\/$/, '')
  const url = base.endsWith('/chat/completions') ? base : `${base}/v1/chat/completions`
  const resp = await fetch(url, {
    method: 'POST',
    signal,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${settings.apiKey}`,
    },
    body: JSON.stringify({
      model: settings.model || 'gpt-4o-mini',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 4096,
    }),
  })
  if (!resp.ok) {
    const detail = await resp.text().catch(() => '')
    throw new Error(`LLM 请求失败 ${resp.status}: ${detail.slice(0, 160)}`)
  }
  const data = await resp.json()
  let html = data?.choices?.[0]?.message?.content || ''
  // 清理可能的代码围栏
  html = html.replace(/^```(?:html)?\s*/i, '').replace(/\s*```$/, '').trim()
  if (!html.toLowerCase().includes('<html')) throw new Error('LLM 未返回有效 HTML')
  return html
}
