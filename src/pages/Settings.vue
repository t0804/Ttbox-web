<template>
  <div class="settings">
    <h1 class="page-title">设置</h1>

    <section class="card">
      <h2>主题</h2>
      <p class="hint">目前只有浅色主题，暗色主题在计划中。</p>
    </section>
  </div>
</template>

<style scoped>
.page-title {
  font-size: 22px;
  font-weight: 700;
  margin-bottom: 20px;
}

.card {
  max-width: 720px;
  padding: 20px;
  margin-bottom: 16px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}

.card h2 {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 8px;
}

.hint {
  font-size: 13px;
  line-height: 1.7;
  color: var(--text-secondary);
  margin-bottom: 14px;
}

</style>
