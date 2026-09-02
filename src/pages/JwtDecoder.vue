<script setup lang="ts">
import { ref, computed } from 'vue'
import { decodeJwt } from '../plugins/jwt-decoder'

const token = ref('')
const result = computed(() => decodeJwt(token.value))

function formatJson(obj: unknown): string {
  if (!obj) return ''
  return JSON.stringify(obj, null, 2)
}

function copy(text: string) {
  navigator.clipboard.writeText(text)
}

function loadSample() {
  token.value = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IuW8oOS4iSIsImlhdCI6MTcxMDAwMDAwMCwiZXhwIjoxODAwMDAwMDAwLCJyb2xlIjoiYWRtaW4ifQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c'
}
</script>

<template>
  <div class="plugin-page">
    <h2>JWT 解码器</h2>
    <div class="editor-area">
      <textarea v-model="token" placeholder="粘贴 JWT Token..." class="editor mono" spellcheck="false"></textarea>
    </div>
    <div class="actions">
      <button @click="loadSample" class="btn">加载示例</button>
      <button @click="token = ''" class="btn">清空</button>
    </div>

    <div v-if="result.error" class="error">{{ result.error }}</div>

    <div v-if="result.header || result.payload" class="jwt-result">
      <div class="jwt-section" v-if="result.header">
        <div class="section-header">
          <span class="section-title">Header</span>
          <button class="copy-btn" @click="copy(formatJson(result.header))">复制</button>
        </div>
        <pre class="json-block">{{ formatJson(result.header) }}</pre>
      </div>

      <div class="jwt-section" v-if="result.payload">
        <div class="section-header">
          <span class="section-title">Payload</span>
          <button class="copy-btn" @click="copy(formatJson(result.payload))">复制</button>
        </div>
        <pre class="json-block">{{ formatJson(result.payload) }}</pre>
        <div class="meta" v-if="result.issuedAt || result.expiresAt">
          <div v-if="result.issuedAt"><span class="meta-label">签发时间:</span> {{ result.issuedAt }}</div>
          <div v-if="result.expiresAt"><span class="meta-label">过期时间:</span> {{ result.expiresAt }}</div>
        </div>
      </div>

      <div class="jwt-section" v-if="result.signature">
        <div class="section-header">
          <span class="section-title">Signature</span>
          <button class="copy-btn" @click="copy(result.signature)">复制</button>
        </div>
        <pre class="json-block sig">{{ result.signature }}</pre>
      </div>
    </div>
  </div>
</template>

<style scoped>
.plugin-page h2 { margin-bottom: 16px; font-size: 20px; }
.editor-area { margin-bottom: 12px; }
.editor { width: 100%; min-height: 100px; padding: 12px; border: 1px solid var(--border); border-radius: var(--radius); font-size: 13px; line-height: 1.5; resize: vertical; outline: none; background: var(--surface); }
.editor:focus { border-color: var(--primary); }
.mono { font-family: 'Cascadia Code', 'Fira Code', monospace; }
.actions { display: flex; gap: 8px; margin-bottom: 16px; }
.btn { padding: 6px 14px; border: 1px solid var(--border); border-radius: var(--radius); background: var(--surface); font-size: 13px; cursor: pointer; transition: all 0.15s; }
.btn:hover { border-color: var(--primary); color: var(--primary); }
.error { padding: 12px; background: #FEF2F2; border: 1px solid #FECACA; border-radius: var(--radius); color: #DC2626; font-size: 13px; margin-bottom: 12px; }
.jwt-result { display: flex; flex-direction: column; gap: 16px; }
.jwt-section { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); overflow: hidden; }
.section-header { display: flex; align-items: center; justify-content: space-between; padding: 10px 14px; background: #F8FAFC; border-bottom: 1px solid var(--border); }
.section-title { font-weight: 600; font-size: 13px; }
.copy-btn { padding: 3px 10px; border: 1px solid var(--border); border-radius: 6px; background: white; font-size: 12px; cursor: pointer; }
.copy-btn:hover { border-color: var(--primary); color: var(--primary); }
.json-block { margin: 0; padding: 14px; font-family: 'Cascadia Code', 'Fira Code', monospace; font-size: 13px; line-height: 1.5; overflow-x: auto; white-space: pre; }
.json-block.sig { color: var(--text-secondary); font-size: 12px; word-break: break-all; }
.meta { padding: 10px 14px; border-top: 1px solid var(--border); font-size: 12px; color: var(--text-secondary); display: flex; gap: 20px; }
.meta-label { font-weight: 500; }
</style>
