export function calc(expression: string): { result: string | null; error: string | null } {
  try {
    const sanitized = expression.replace(/[^-()\d/*+%.]/g, '')
    if (!sanitized) return { result: null, error: '表达式为空' }
    const fn = new Function(`"use strict"; return (${sanitized})`)
    const val = fn()
    if (typeof val !== 'number' || !isFinite(val)) {
      return { result: null, error: '结果不是有效数字' }
    }
    return { result: String(val), error: null }
  } catch (e) {
    return { result: null, error: (e as Error).message }
  }
}
