export interface JwtPayload {
  [key: string]: unknown
}

export interface JwtResult {
  header: JwtPayload | null
  payload: JwtPayload | null
  signature: string
  error: string | null
  expiresAt: string | null
  issuedAt: string | null
}

function base64UrlDecode(str: string): string {
  const base64 = str.replace(/-/g, '+').replace(/_/g, '/')
  const padded = base64 + '='.repeat((4 - base64.length % 4) % 4)
  return decodeURIComponent(
    atob(padded).split('').map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)).join('')
  )
}

export function decodeJwt(token: string): JwtResult {
  const parts = token.trim().split('.')
  if (parts.length < 2 || parts.length > 3) {
    return { header: null, payload: null, signature: '', error: 'JWT 格式无效，需要 Header.Payload.Signature', expiresAt: null, issuedAt: null }
  }

  try {
    const header = JSON.parse(base64UrlDecode(parts[0]))
    const payload = JSON.parse(base64UrlDecode(parts[1]))
    const signature = parts[2] || ''

    let expiresAt: string | null = null
    let issuedAt: string | null = null

    if (payload.exp) {
      expiresAt = new Date(payload.exp * 1000).toLocaleString('zh-CN')
    }
    if (payload.iat) {
      issuedAt = new Date(payload.iat * 1000).toLocaleString('zh-CN')
    }

    return { header, payload, signature, error: null, expiresAt, issuedAt }
  } catch (e) {
    return { header: null, payload: null, signature: '', error: `解码失败: ${(e as Error).message}`, expiresAt: null, issuedAt: null }
  }
}
