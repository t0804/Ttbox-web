<script setup lang="ts">
import { ref } from 'vue'
import { calc } from '../plugins/calculator'

const input = ref('')
const output = ref('')
const status = ref('')

function onCalc() {
  const { result, error } = calc(input.value)
  if (result !== null) {
    output.value = result
    status.value = '✅ 计算成功'
  } else {
    status.value = `❌ ${error}`
  }
}
</script>

<template>
  <div class="plugin-page">
    <h2>计算器</h2>
    <div class="editor-area">
      <input v-model="input" placeholder="输入表达式，如 2*(3+4)" class="calc-input" @keyup.enter="onCalc" />
    </div>
    <div class="actions">
      <button @click="onCalc" class="btn btn-primary">计算</button>
      <span v-if="status" class="status">{{ status }}</span>
    </div>
    <div class="editor-area" v-if="output">
      <div class="result">{{ output }}</div>
    </div>
  </div>
</template>

<style scoped>
.plugin-page h2 { margin-bottom: 16px; font-size: 20px; }
.editor-area { margin-bottom: 12px; }
.calc-input { width: 100%; padding: 12px; border: 1px solid var(--border); border-radius: var(--radius); font-family: 'Cascadia Code', 'Fira Code', monospace; font-size: 16px; outline: none; background: var(--surface); }
.calc-input:focus { border-color: var(--primary); }
.actions { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; }
.btn { padding: 8px 16px; border: 1px solid var(--border); border-radius: var(--radius); background: var(--surface); font-size: 13px; cursor: pointer; transition: all 0.15s; }
.btn:hover { border-color: var(--primary); color: var(--primary); }
.btn-primary { background: var(--primary); color: white; border-color: var(--primary); }
.btn-primary:hover { background: var(--primary-hover); color: white; }
.result { padding: 16px; background: #F1F5F9; border-radius: var(--radius); font-family: 'Cascadia Code', 'Fira Code', monospace; font-size: 24px; font-weight: 600; }
.status { margin-left: 8px; font-size: 13px; color: var(--text-secondary); }
</style>
