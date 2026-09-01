export const isElectron = (): boolean => {
  return window.electronAPI !== undefined
}

export const getPlatform = (): 'electron' | 'web' => {
  return isElectron() ? 'electron' : 'web'
}

export const getPlatformInfo = () => {
  if (isElectron()) {
    return {
      platform: 'electron' as const,
      os: window.electronAPI?.platform || 'unknown'
    }
  }
  return {
    platform: 'web' as const,
    os: navigator.platform
  }
}
