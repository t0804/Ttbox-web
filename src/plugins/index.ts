import type { Component } from 'vue'

export interface Plugin {
  id: string
  name: string
  version: string
  icon: string
  description: string
  component: Component
}

import JsonFormatter from '../pages/JsonFormatter.vue'

export const plugins: Plugin[] = [
  {
    id: 'json-formatter',
    name: 'JSON格式化',
    version: '1.0.0',
    icon: '📄',
    description: '格式化、压缩、校验 JSON',
    component: JsonFormatter
  }
]
