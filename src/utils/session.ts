import { ref } from 'vue'
import { fetchRole } from './api'

export type SessionRole = 'owner' | 'guest' | 'unknown'

/** 当前角色：unknown 表示还没向后端确认。 */
export const sessionRole = ref<SessionRole>('unknown')

let pending: Promise<SessionRole> | null = null

/** 确认一次角色，之后复用缓存；后端不可达时按 guest 处理。 */
export async function ensureRole(): Promise<SessionRole> {
  if (sessionRole.value !== 'unknown') return sessionRole.value
  if (pending) return pending

  const task = (async (): Promise<SessionRole> => {
    try {
      const role: SessionRole = await fetchRole()
      sessionRole.value = role
      return role
    } catch {
      sessionRole.value = 'guest'
      return 'guest'
    } finally {
      pending = null
    }
  })()

  pending = task
  return task
}

export function setSessionRole(role: SessionRole): void {
  sessionRole.value = role
}
