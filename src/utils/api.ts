const DEFAULT_BASE = (
  (import.meta.env.VITE_API_BASE as string | undefined)?.trim() || 'http://127.0.0.1:8000'
).replace(/\/+$/, '')

const BASE_STORAGE_KEY = 'ttbox_api_base'
const KEY_STORAGE_KEY = 'ttbox_api_key'
const TOKEN_STORAGE_KEY = 'ttbox_admin_token'

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

/** 当前后端地址：优先取设置页保存的值，否则用构建时的 VITE_API_BASE / 默认值。 */
export function getApiBase(): string {
  const stored = localStorage.getItem(BASE_STORAGE_KEY)?.trim()
  return (stored || DEFAULT_BASE).replace(/\/+$/, '')
}

export function setApiBase(value: string): void {
  const trimmed = value.trim()
  if (trimmed) localStorage.setItem(BASE_STORAGE_KEY, trimmed)
  else localStorage.removeItem(BASE_STORAGE_KEY)
}

/** 当前 API Key：后端设置 TTBOX_API_KEY 时必填，否则可以留空。 */
export function getApiKey(): string {
  return localStorage.getItem(KEY_STORAGE_KEY)?.trim() || ''
}

export function setApiKey(value: string): void {
  const trimmed = value.trim()
  if (trimmed) localStorage.setItem(KEY_STORAGE_KEY, trimmed)
  else localStorage.removeItem(KEY_STORAGE_KEY)
}

/** 管理员登录后拿到的会话令牌。 */
export function getAdminToken(): string {
  return localStorage.getItem(TOKEN_STORAGE_KEY) || ''
}

export function setAdminToken(token: string): void {
  if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token)
  else localStorage.removeItem(TOKEN_STORAGE_KEY)
}

export function clearAdminToken(): void {
  localStorage.removeItem(TOKEN_STORAGE_KEY)
}

/** 用密码登录管理员，成功后会保存会话令牌。 */
export async function adminLogin(password: string): Promise<{ token: string; expires_at: string }> {
  const response = await fetch(`${getApiBase()}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password })
  })
  if (!response.ok) {
    const detail = await response
      .json()
      .then((data) => data?.detail as string | undefined)
      .catch(() => undefined)
    throw new ApiError(detail || `登录失败（HTTP ${response.status}）`, response.status)
  }
  const data = (await response.json()) as { token: string; expires_at: string }
  setAdminToken(data.token)
  return data
}

export function adminLogout(): void {
  clearAdminToken()
}

/** 查询当前角色：owner / guest。 */
export async function fetchRole(): Promise<'owner' | 'guest'> {
  try {
    const data = await apiJson<{ role: string }>('/api/auth/me')
    return data.role === 'owner' ? 'owner' : 'guest'
  } catch {
    return 'guest'
  }
}

/** 统一请求：自动拼接后端地址并带上 X-API-Key。 */
export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers)
  const key = getApiKey()
  if (key) headers.set('X-API-Key', key)
  const token = getAdminToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  const url = `${getApiBase()}${path.startsWith('/') ? path : `/${path}`}`
  return fetch(url, { ...init, headers })
}

/** 请求 JSON；非 2xx 抛出带后端 detail 的 ApiError。 */
export async function apiJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await apiFetch(path, init)
  if (!response.ok) {
    const detail = await response
      .json()
      .then((data) => data?.detail as string | undefined)
      .catch(() => undefined)
    throw new ApiError(detail || `请求失败（HTTP ${response.status}）`, response.status)
  }
  return (await response.json()) as T
}

/** 把 ApiError 转成给用户看的提示。 */
export function describeApiError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) return '需要管理员登录，请到 /admin 登录后再试'
    return error.message
  }
  const message = (error as Error)?.message || '未知错误'
  return `${message}。请确认后端已启动（${getApiBase()}）`
}
