import { ref } from 'vue'
import { apiJson } from './api'

interface ToolVisibility {
  hidden: string[]
}

/** 被管理员隐藏的工具 id 集合；没有记录的 id 默认可见。 */
export const hiddenToolIds = ref<ReadonlySet<string>>(new Set())

/** 是否已经成功从后端加载过可见性配置。 */
export const toolVisibilityLoaded = ref(false)

let pending: Promise<void> | null = null

function apply(data: ToolVisibility): void {
  hiddenToolIds.value = new Set(Array.isArray(data.hidden) ? data.hidden : [])
  toolVisibilityLoaded.value = true
}

export function isToolHidden(id: string): boolean {
  return hiddenToolIds.value.has(id)
}

/** 拉取工具箱可见性配置；失败时抛出错误，由调用方决定是否按全部可见降级。 */
export function loadToolVisibility(force = false): Promise<void> {
  if (toolVisibilityLoaded.value && !force) return Promise.resolve()
  if (pending) return pending

  pending = (async () => {
    try {
      apply(await apiJson<ToolVisibility>('/api/tools/visibility'))
    } finally {
      pending = null
    }
  })()
  return pending
}

/** 管理员保存隐藏列表（整体覆盖），并同步更新前端缓存。 */
export async function saveHiddenToolIds(hidden: string[]): Promise<string[]> {
  const data = await apiJson<ToolVisibility>('/api/tools/visibility', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ hidden })
  })
  apply(data)
  return [...hiddenToolIds.value]
}
