<script setup lang="ts">
import { ref } from 'vue'
import { hashText, hashFile, ALGORITHMS, type HashAlgorithm } from '../plugins/hash-calc'

const input = ref('')
const algo = ref<HashAlgorithm>('SHA-256')
const output = ref('')
const status = ref('')
const fileName = ref('')

async function onHashText() {
  status.value = '计算中...'
  output.value = await hashText(input.value, algo.value)
  status.value = '✅ 计算完成'
}

async function onHashFile(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  fileName.value = file.name
  status.value = '计算中...'
  output.value = await hashFile(file, algo.value)
  status.value = `✅ ${file.name} 计算完成`
}
</script>

<template>
  <div class="plugin-page">
    <h2>哈希计算</h2>
    <div class="editor-area">
      <textarea v-model="input" placeholder="输入文本..." class="editor" spellcheck="false"></textarea>
    </div>
    <div class="actions">
      <select v-model="algo" class="select">
        <option v-for="a in ALGORITHMS" :key="a" :value="a">{{ a }}</option>
      </select>
      <button @click="onHashText" class="btn btn-primary">计算文本哈希</button>
      <label class="btn">
        选择文件
        <input type="file" @change="onHashFile" style="display:none" />
      </label>
      <span v-if="status" class="status">{{ status }}</span>
    </div>
    <div class="editor-area" v-if="output">
      <textarea :value="output" readonly class="editor output mono" spellcheck="false"></textarea>
    </div>
  </div>
</template>

<style scoped>
.plugin-page h2 { margin-bottom: 16px; font-size: 20px; }
.editor-area { margin-bottom: 12px; }
.editor { width: 100%; min-height: 150px; padding: 12px; border: 1px solid var(--border); border-radius: var(--radius); font-family: 'Cascadia Code', 'Fira Code', monospace; font-size: 13px; line-height: 1.5; resize: vertical; outline: none; background: var(--surface); }
.editor:focus { border-color: var(--primary); }
.output { background: #F1F5F9; }
.mono { font-size: 12px; }
.actions { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; flex-wrap: wrap; }
.select { padding: 8px 12px; border: 1px solid var(--border); border-radius: var(--radius); background: var(--surface); font-size: 13px; outline: none; }
.btn { padding: 8px 16px; border: 1px solid var(--border); border-radius: var(--radius); background: var(--surface); font-size: 13px; cursor: pointer; transition: all 0.15s; }
.btn:hover { border-color: var(--primary); color: var(--primary); }
.btn-primary { background: var(--primary); color: white; border-color: var(--primary); }
.btn-primary:hover { background: var(--primary-hover); color: white; }
.status { margin-left: 8px; font-size: 13px; color: var(--text-secondary); }
</style>
