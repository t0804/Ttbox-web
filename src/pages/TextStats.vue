<script setup lang="ts">
import { ref, computed } from 'vue'
import { analyzeText } from '../plugins/text-stats'

const input = ref('')

const stats = computed(() => analyzeText(input.value))

const items = computed(() => [
  { label: '字符数', value: stats.value.characters },
  { label: '字符数(不含空格)', value: stats.value.charactersNoSpace },
  { label: '单词/词语数', value: stats.value.words },
  { label: '行数', value: stats.value.lines },
  { label: '段落数', value: stats.value.paragraphs },
  { label: '句子数', value: stats.value.sentences },
  { label: '中文字符', value: stats.value.chinese },
  { label: '英文单词', value: stats.value.english },
  { label: '数字', value: stats.value.numbers },
  { label: '标点符号', value: stats.value.punctuation },
])
</script>

<template>
  <div class="plugin-page">
    <h2>文本统计</h2>
    <div class="editor-area">
      <textarea v-model="input" placeholder="粘贴或输入文本..." class="editor" spellcheck="false"></textarea>
    </div>
    <div class="stats-grid">
      <div v-for="item in items" :key="item.label" class="stat-item">
        <div class="stat-value">{{ item.value }}</div>
        <div class="stat-label">{{ item.label }}</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.plugin-page h2 { margin-bottom: 16px; font-size: 20px; }
.editor-area { margin-bottom: 16px; }
.editor { width: 100%; min-height: 200px; padding: 12px; border: 1px solid var(--border); border-radius: var(--radius); font-family: 'Cascadia Code', 'Fira Code', monospace; font-size: 13px; line-height: 1.5; resize: vertical; outline: none; background: var(--surface); }
.editor:focus { border-color: var(--primary); }
.stats-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 12px; }
.stat-item { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 16px; text-align: center; }
.stat-value { font-size: 28px; font-weight: 700; color: var(--primary); font-variant-numeric: tabular-nums; }
.stat-label { font-size: 12px; color: var(--text-secondary); margin-top: 4px; }
</style>
