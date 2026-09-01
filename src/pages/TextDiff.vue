<script setup lang="ts">
import { ref, computed } from 'vue'
import { diffText } from '../plugins/text-diff'

const oldText = ref('')
const newText = ref('')

const diffResult = computed(() => diffText(oldText.value, newText.value))
</script>

<template>
  <div class="plugin-page">
    <h2>文本对比</h2>
    <div class="panes">
      <div class="pane">
        <div class="pane-label">原文本</div>
        <textarea v-model="oldText" placeholder="输入原文本..." class="editor" spellcheck="false"></textarea>
      </div>
      <div class="pane">
        <div class="pane-label">对比文本</div>
        <textarea v-model="newText" placeholder="输入对比文本..." class="editor" spellcheck="false"></textarea>
      </div>
    </div>
    <div class="diff-result" v-if="oldText || newText">
      <div class="pane-label">对比结果</div>
      <div class="diff-lines">
        <div
          v-for="(line, i) in diffResult"
          :key="i"
          class="diff-line"
          :class="line.type"
        >
          <span class="diff-marker">{{ line.type === 'added' ? '+' : line.type === 'removed' ? '-' : ' ' }}</span>
          <span class="diff-text">{{ line.text }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.plugin-page h2 { margin-bottom: 16px; font-size: 20px; }
.panes { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 12px; }
.pane-label { font-size: 12px; color: var(--text-secondary); margin-bottom: 4px; }
.editor { width: 100%; min-height: 200px; padding: 12px; border: 1px solid var(--border); border-radius: var(--radius); font-family: 'Cascadia Code', 'Fira Code', monospace; font-size: 13px; line-height: 1.5; resize: vertical; outline: none; background: var(--surface); }
.editor:focus { border-color: var(--primary); }
.diff-result { margin-top: 8px; }
.diff-lines { border: 1px solid var(--border); border-radius: var(--radius); overflow: auto; max-height: 300px; font-family: 'Cascadia Code', 'Fira Code', monospace; font-size: 13px; }
.diff-line { display: flex; padding: 2px 12px; line-height: 1.6; }
.diff-line.added { background: #DCFCE7; }
.diff-line.removed { background: #FEE2E2; text-decoration: line-through; opacity: 0.7; }
.diff-line.equal { color: var(--text-secondary); }
.diff-marker { width: 20px; flex-shrink: 0; text-align: center; font-weight: 600; }
.diff-text { white-space: pre; }
</style>
