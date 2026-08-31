<script setup lang="ts">
import { ref } from 'vue'
import { formatJson, compactJson, verifyJson } from '../plugins/json-formatter'

const input = ref('')
const output = ref('')
const status = ref('')

const onFormat = () => {
  const { result, error } = formatJson(input.value)
  if (result !== null) {
    output.value = result
    status.value = '✅ 格式化成功'
  } else {
    status.value = `❌ ${error}`
  }
}

const onCompact = () => {
  const { result, error } = compactJson(input.value)
  if (result !== null) {
    output.value = result
    status.value = '✅ 压缩成功'
  } else {
    status.value = `❌ ${error}`
  }
}

const onVerify = () => {
  const { valid, error } = verifyJson(input.value)
  if (valid) {
    status.value = '✅ JSON 合法'
  } else {
    status.value = `❌ ${error}`
  }
}
</script>

<template>
  <div class="plugin-page">
    <h2>JSON 格式化</h2>

    <div class="editor-area">
      <textarea
        v-model="input"
        placeholder="粘贴 JSON 内容..."
        class="editor"
        spellcheck="false"
      ></textarea>
    </div>

    <div class="actions">
      <button @click="onFormat" class="btn btn-primary">格式化</button>
      <button @click="onCompact" class="btn">压缩</button>
      <button @click="onVerify" class="btn">校验</button>
      <span v-if="status" class="status">{{ status }}</span>
    </div>

    <div class="editor-area" v-if="output">
      <textarea
        :value="output"
        readonly
        class="editor output"
        spellcheck="false"
      ></textarea>
    </div>
  </div>
</template>

<style scoped>
.plugin-page h2 {
  margin-bottom: 16px;
  font-size: 20px;
}

.editor-area {
  margin-bottom: 12px;
}

.editor {
  width: 100%;
  min-height: 200px;
  padding: 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  font-family: 'Cascadia Code', 'Fira Code', monospace;
  font-size: 13px;
  line-height: 1.5;
  resize: vertical;
  outline: none;
  background: var(--surface);
}

.editor:focus {
  border-color: var(--primary);
}

.output {
  background: #F1F5F9;
}

.actions {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

.btn {
  padding: 8px 16px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  font-size: 13px;
  cursor: pointer;
  transition: all 0.15s;
}

.btn:hover {
  border-color: var(--primary);
  color: var(--primary);
}

.btn-primary {
  background: var(--primary);
  color: white;
  border-color: var(--primary);
}

.btn-primary:hover {
  background: var(--primary-hover);
  color: white;
}

.status {
  margin-left: 8px;
  font-size: 13px;
  color: var(--text-secondary);
}
</style>
