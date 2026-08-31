export function formatJson(text: string): { result: string | null; error: string | null } {
  try {
    const data = JSON.parse(text)
    return { result: JSON.stringify(data, null, 2), error: null }
  } catch (e) {
    return { result: null, error: (e as Error).message }
  }
}

export function compactJson(text: string): { result: string | null; error: string | null } {
  try {
    const data = JSON.parse(text)
    return { result: JSON.stringify(data), error: null }
  } catch (e) {
    return { result: null, error: (e as Error).message }
  }
}

export function verifyJson(text: string): { valid: boolean; error: string | null } {
  try {
    JSON.parse(text)
    return { valid: true, error: null }
  } catch (e) {
    return { valid: false, error: (e as Error).message }
  }
}
