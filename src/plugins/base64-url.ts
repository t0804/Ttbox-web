export function base64Encode(text: string): string {
  return btoa(unescape(encodeURIComponent(text)))
}

export function base64Decode(encoded: string): string {
  return decodeURIComponent(escape(atob(encoded)))
}

export function urlEncode(text: string): string {
  return encodeURIComponent(text)
}

export function urlDecode(encoded: string): string {
  return decodeURIComponent(encoded)
}
