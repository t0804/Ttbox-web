<script setup lang="ts">
import { ref } from 'vue'
import { base64Encode, base64Decode, urlEncode, urlDecode } from '../plugins/base64-url'

const input = ref('')
const output = ref('')
const status = ref('')

const ops = [
  { label: 'Base64 编码', fn: base64Encode },
  { label: 'Base64 解码', fn: base64Decode },
  { label: 'URL 编码', fn: urlEncode },
  { label: 'URL 解码', fn: urlDecode },
]

function run(fn: (s: string) => string) {
  try {
    output.value = fn(input.value)
    status.value = '✅ 成功'
  } catch (e) {
    status.value = `❌ ${(e as Error).message}`
  }
}
</script>

<template>
  <div class="plugin-page">
    <h2>Base64 / URL 编解码</h2>
    <div class="editor-area">
      <textarea v-model="input" placeholder="输入文本..." class="editor" spellcheck="false"></textarea>
    </div>
    <div class="actions">
      <button v-for="op in ops" :key="op.label" @click="run(op.fn)" class="btn">{{ op.label }}</button>
      <span v-if="status" class="status">{{ status }}</span>
    </div>
    <div class="editor-area" v-if="output">
      <textarea :value="output" readonly class="editor output" spellcheck="false"></textarea>
    </div>
  </div>
</template>

<style scoped>
.plugin-page h2 { margin-bottom: 16px; font-size: 20px; }
.editor-area { margin-bottom: 12px; }
.editor { width: 100%; min-height: 200px; padding: 12px; border: 1px solid var(--border); border-radius: var(--radius); font-family: 'Cascadia Code', 'Fira Code', monospace; font-size: 13px; line-height: 1.5; resize: vertical; outline: none; background: var(--surface); }
.editor:focus { border-color: var(--primary); }
.output { background: #F1F5F9; }
.actions { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; flex-wrap: wrap; }
.btn { padding: 8px 16px; border: 1px solid var(--border); border-radius: var(--radius); background: var(--surface); font-size: 13px; cursor: pointer; transition: all 0.15s; }
.btn:hover { border-color: var(--primary); color: var(--primary); }
.status { margin-left: 8px; font-size: 13px; color: var(--text-secondary); }
</style>
