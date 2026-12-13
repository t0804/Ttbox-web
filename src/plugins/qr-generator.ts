import { encodeQr } from './qr-encode'

/** 二维码四周的静区宽度（模块数），规范要求至少 4 */
const QUIET_ZONE = 4

export interface QrRenderResult {
  canvas: HTMLCanvasElement
  version: number
  mask: number
  moduleCount: number
}

/**
 * 把文本渲染成二维码画布。
 *
 * 使用真正的 QR 编码（字节模式、纠错等级 M），生成结果可被手机/扫码器识别。
 * 每个模块使用整数像素绘制，避免缩放产生的接缝。
 */
export function generateQR(text: string, size = 300): QrRenderResult {
  const qr = encodeQr(text)
  const moduleCount = qr.size + QUIET_ZONE * 2
  const cellSize = Math.max(1, Math.floor(size / moduleCount))
  const pixels = cellSize * moduleCount

  const canvas = document.createElement('canvas')
  canvas.width = pixels
  canvas.height = pixels

  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('当前环境不支持 Canvas 2D')

  ctx.fillStyle = '#FFFFFF'
  ctx.fillRect(0, 0, pixels, pixels)
  ctx.fillStyle = '#000000'
  for (let y = 0; y < qr.size; y++) {
    for (let x = 0; x < qr.size; x++) {
      if (qr.modules[y][x]) {
        ctx.fillRect((x + QUIET_ZONE) * cellSize, (y + QUIET_ZONE) * cellSize, cellSize, cellSize)
      }
    }
  }

  return { canvas, version: qr.version, mask: qr.mask, moduleCount }
}
