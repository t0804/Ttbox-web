<script setup lang="ts">
import { ref, computed } from 'vue'

const pattern = ref('')
const text = ref('')
const status = ref('')

const matches = computed(() => {
  if (!pattern.value || !text.value) return []
  try {
    const re = new RegExp(pattern.value, 'g')
    const result: { index: number; match: string }[] = []
    let m
    while ((m = re.exec(text.value)) !== null) {
      result.push({ index: m.index, match: m[0] })
      if (!re.global) break
    }
    status.value = `找到 ${result.length} 个匹配`
    return result
  } catch (e) {
    status.value = `❌ ${(e as Error).message}`
    return []
  }
})

const highlighted = computed(() => {
  if (!pattern.value || !text.value) return text.value
  try {
    const re = new RegExp(pattern.value, 'g')
    return text.value.replace(re, m => `<mark>${m}</mark>`)
  } catch {
    return text.value
  }
})
</script>

<template>
  <div class="plugin-page">
    <h2>正则测试器</h2>
    <div class="input-row">
      <input v-model="pattern" placeholder="输入正则表达式..." class="regex-input" />
      <span v-if="status" class="status">{{ status }}</span>
    </div>
    <div class="panes">
      <div class="pane">
        <div class="pane-label">测试文本</div>
        <textarea v-model="text" placeholder="输入测试文本..." class="editor" spellcheck="false"></textarea>
      </div>
      <div class="pane">
        <div class="pane-label">高亮结果</div>
        <div class="editor highlight" v-html="highlighted"></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.plugin-page h2 { margin-bottom: 16px; font-size: 20px; }
.input-row { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
.regex-input { flex: 1; padding: 10px 12px; border: 1px solid var(--border); border-radius: var(--radius); font-family: 'Cascadia Code', 'Fira Code', monospace; font-size: 14px; outline: none; background: var(--surface); }
.regex-input:focus { border-color: var(--primary); }
.panes { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.pane-label { font-size: 12px; color: var(--text-secondary); margin-bottom: 4px; }
.editor { width: 100%; min-height: 300px; padding: 12px; border: 1px solid var(--border); border-radius: var(--radius); font-family: 'Cascadia Code', 'Fira Code', monospace; font-size: 13px; line-height: 1.5; resize: vertical; outline: none; background: var(--surface); white-space: pre-wrap; word-break: break-all; }
.editor:focus { border-color: var(--primary); }
.highlight { overflow: auto; }
.highlight :deep(mark) { background: #FEF08A; padding: 1px 2px; border-radius: 2px; }
.status { font-size: 13px; color: var(--text-secondary); white-space: nowrap; }
</style>
