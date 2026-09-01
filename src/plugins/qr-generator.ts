export function generateQR(text: string, size: number = 200): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  canvas.width = size
  canvas.height = size

  const modules = encode(text)
  const moduleCount = modules.length
  const cellSize = size / moduleCount

  ctx.fillStyle = '#FFFFFF'
  ctx.fillRect(0, 0, size, size)

  ctx.fillStyle = '#000000'
  for (let r = 0; r < moduleCount; r++) {
    for (let c = 0; c < moduleCount; c++) {
      if (modules[r][c]) {
        ctx.fillRect(c * cellSize, r * cellSize, cellSize + 0.5, cellSize + 0.5)
      }
    }
  }
  return canvas
}

function encode(text: string): boolean[][] {
  const data = new TextEncoder().encode(text)
  const len = data.length
  const version = len < 20 ? 1 : len < 50 ? 2 : len < 100 ? 3 : 4
  const size = 17 + version * 4
  const modules: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false))
  const reserved: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false))

  placeFinder(modules, reserved, 0, 0)
  placeFinder(modules, reserved, size - 7, 0)
  placeFinder(modules, reserved, 0, size - 7)

  for (let i = 8; i < size - 8; i++) {
    modules[6][i] = i % 2 === 0
    modules[i][6] = i % 2 === 0
    reserved[6][i] = true
    reserved[i][6] = true
  }

  let bitIndex = 0
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right--
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const col = right - j
        const upward = ((right + 1) & 2) === 0
        const row = upward ? size - 1 - vert : vert
        if (!reserved[row][col] && bitIndex < len * 8) {
          modules[row][col] = (data[bitIndex >> 3] >> (7 - (bitIndex & 7))) === 1
          bitIndex++
        }
      }
    }
  }

  return modules
}

function placeFinder(modules: boolean[][], reserved: boolean[][], row: number, col: number) {
  const pattern = [
    [1,1,1,1,1,1,1],
    [1,0,0,0,0,0,1],
    [1,0,1,1,1,0,1],
    [1,0,1,1,1,0,1],
    [1,0,1,1,1,0,1],
    [1,0,0,0,0,0,1],
    [1,1,1,1,1,1,1]
  ]
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 7; c++) {
      const mr = row + r, mc = col + c
      if (mr >= 0 && mr < modules.length && mc >= 0 && mc < modules.length) {
        modules[mr][mc] = pattern[r][c] === 1
        reserved[mr][mc] = true
      }
    }
  }
}
