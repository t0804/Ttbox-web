/// <reference types="vite/client" />
/// <reference types="electron-vue/env" />

interface Window {
  electronAPI?: {
    platform: string
  }
}
