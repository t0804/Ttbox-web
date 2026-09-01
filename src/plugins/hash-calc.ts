export type HashAlgorithm = 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512'

const ALGORITHMS: HashAlgorithm[] = ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512']

function bufToHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('')
}

async function hashBuffer(algo: HashAlgorithm, buf: ArrayBuffer): Promise<string> {
  const hashBuf = await crypto.subtle.digest(algo, buf)
  return bufToHex(hashBuf)
}

function strToBuf(text: string): ArrayBuffer {
  return new TextEncoder().encode(text).buffer
}

export async function hashText(text: string, algo: HashAlgorithm): Promise<string> {
  return hashBuffer(algo, strToBuf(text))
}

export async function hashFile(file: File, algo: HashAlgorithm): Promise<string> {
  const buf = await file.arrayBuffer()
  return hashBuffer(algo, buf)
}

export { ALGORITHMS }
