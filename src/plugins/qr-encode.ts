/**
 * 最小可用的二维码编码器（字节模式、纠错等级 M、版本 1-40）。
 *
 * 纯 TypeScript 实现，不依赖 DOM，便于单独测试。
 * 算法结构参考 Project Nayuki 的 QR Code generator（MIT License）：
 * https://www.nayuki.io/page/qr-code-generator-library
 *
 * 与之前的手写「假二维码」不同，这里包含完整的：
 * - 数据编码 + 终止符 + 填充字节
 * - Reed-Solomon 纠错码与分块交织
 * - 定位/校正/时序图案
 * - 格式信息与版本信息（BCH 校验）
 * - 8 种掩码 + 罚分选优
 */

export interface QrCode {
  /** 每边模块数（不含静区） */
  size: number
  version: number
  mask: number
  /** modules[y][x]，true 表示深色 */
  modules: boolean[][]
}

/** 纠错等级 M：每块纠错码字数（下标即版本号，0 占位） */
const ECC_CODEWORDS_PER_BLOCK_M = [
  -1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28,
  28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28
]

/** 纠错等级 M：纠错块数量 */
const NUM_ERROR_CORRECTION_BLOCKS_M = [
  -1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25,
  26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49
]

const MIN_VERSION = 1
const MAX_VERSION = 40

export interface EncodeOptions {
  /** 最小版本（1-40），默认 1 */
  minVersion?: number
  /** 最大版本（1-40），默认 40 */
  maxVersion?: number
}

/** 编码文本，返回模块矩阵；内容超出容量时抛错。 */
export function encodeQr(text: string, options: EncodeOptions = {}): QrCode {
  const bytes = new TextEncoder().encode(text)
  const minVersion = clamp(options.minVersion ?? MIN_VERSION, MIN_VERSION, MAX_VERSION)
  const maxVersion = clamp(options.maxVersion ?? MAX_VERSION, minVersion, MAX_VERSION)

  let version = -1
  for (let v = minVersion; v <= maxVersion; v++) {
    const countBits = v <= 9 ? 8 : 16
    if (4 + countBits + bytes.length * 8 <= getNumDataCodewords(v) * 8) {
      version = v
      break
    }
  }
  if (version < 0) {
    const maxBytes = getByteCapacity(maxVersion)
    throw new Error(`内容过长：共 ${bytes.length} 字节，二维码最多支持 ${maxBytes} 字节（版本 ${maxVersion}）`)
  }

  const qr = new QrBuilder(version)
  qr.drawFunctionPatterns()
  qr.drawCodewords(addEccAndInterleave(buildDataCodewords(bytes, version), version))
  qr.chooseMask()
  return { size: qr.size, version, mask: qr.mask, modules: qr.modules }
}

/** 指定版本下字节模式的容量（字节数） */
export function getByteCapacity(version: number): number {
  const countBits = version <= 9 ? 8 : 16
  return Math.floor((getNumDataCodewords(version) * 8 - 4 - countBits) / 8)
}

/** 版本 40、纠错等级 M 时的最大字节容量 */
export const MAX_BYTE_CAPACITY = getByteCapacity(MAX_VERSION)

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

/** 该版本的数据码字总数（已扣除纠错码字） */
function getNumDataCodewords(version: number): number {
  return (
    Math.floor(getNumRawDataModules(version) / 8) -
    ECC_CODEWORDS_PER_BLOCK_M[version] * NUM_ERROR_CORRECTION_BLOCKS_M[version]
  )
}

/** 该版本可用于数据+纠错的模块数（不含功能图案） */
function getNumRawDataModules(version: number): number {
  let result = (16 * version + 128) * version + 64
  if (version >= 2) {
    const numAlign = Math.floor(version / 7) + 2
    result -= (25 * numAlign - 10) * numAlign - 55
    if (version >= 7) result -= 36
  }
  return result
}

/* ------------------------------ 数据码字 ------------------------------ */

class BitBuffer {
  readonly bits: number[] = []

  get length(): number {
    return this.bits.length
  }

  append(value: number, length: number): void {
    for (let i = length - 1; i >= 0; i--) {
      this.bits.push((value >>> i) & 1)
    }
  }
}

function buildDataCodewords(bytes: Uint8Array, version: number): Uint8Array {
  const capacityBits = getNumDataCodewords(version) * 8
  const bits = new BitBuffer()
  bits.append(0b0100, 4) // 字节模式
  bits.append(bytes.length, version <= 9 ? 8 : 16)
  for (const byte of bytes) bits.append(byte, 8)

  // 终止符（最多 4 bit）
  bits.append(0, Math.min(4, capacityBits - bits.length))
  // 补齐到字节边界
  bits.append(0, (8 - (bits.length % 8)) % 8)
  // 交替填充字节
  for (let pad = 0xec; bits.length < capacityBits; pad ^= 0xec ^ 0x11) {
    bits.append(pad, 8)
  }

  const result = new Uint8Array(capacityBits / 8)
  for (let i = 0; i < bits.length; i++) {
    if (bits.bits[i]) result[i >>> 3] |= 0x80 >>> (i & 7)
  }
  return result
}

function addEccAndInterleave(data: Uint8Array, version: number): Uint8Array {
  const numBlocks = NUM_ERROR_CORRECTION_BLOCKS_M[version]
  const blockEccLen = ECC_CODEWORDS_PER_BLOCK_M[version]
  const rawCodewords = Math.floor(getNumRawDataModules(version) / 8)
  const numShortBlocks = numBlocks - (rawCodewords % numBlocks)
  const shortBlockLen = Math.floor(rawCodewords / numBlocks)

  const divisor = reedSolomonComputeDivisor(blockEccLen)
  const blocks: number[][] = []
  let offset = 0
  for (let i = 0; i < numBlocks; i++) {
    const dataLen = shortBlockLen - blockEccLen + (i < numShortBlocks ? 0 : 1)
    const dat = Array.from(data.subarray(offset, offset + dataLen))
    offset += dataLen
    const ecc = reedSolomonComputeRemainder(dat, divisor)
    const block = dat.slice()
    if (i < numShortBlocks) block.push(0)
    block.push(...ecc)
    blocks.push(block)
  }

  const result = new Uint8Array(rawCodewords)
  let k = 0
  for (let i = 0; i < blocks[0].length; i++) {
    for (let j = 0; j < blocks.length; j++) {
      if (i !== shortBlockLen - blockEccLen || j >= numShortBlocks) {
        result[k++] = blocks[j][i]
      }
    }
  }
  return result
}

function reedSolomonComputeDivisor(degree: number): Uint8Array {
  const result = new Uint8Array(degree)
  result[degree - 1] = 1
  let root = 1
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < degree; j++) {
      result[j] = reedSolomonMultiply(result[j], root)
      if (j + 1 < degree) result[j] ^= result[j + 1]
    }
    root = reedSolomonMultiply(root, 0x02)
  }
  return result
}

function reedSolomonComputeRemainder(data: number[], divisor: Uint8Array): Uint8Array {
  const result = new Uint8Array(divisor.length)
  for (const byte of data) {
    const factor = byte ^ result[0]
    result.copyWithin(0, 1)
    result[result.length - 1] = 0
    for (let i = 0; i < result.length; i++) {
      result[i] ^= reedSolomonMultiply(divisor[i], factor)
    }
  }
  return result
}

function reedSolomonMultiply(x: number, y: number): number {
  let z = 0
  for (let i = 7; i >= 0; i--) {
    z = ((z << 1) ^ ((z >>> 7) * 0x11d)) & 0xff
    z ^= ((y >>> i) & 1) * x
  }
  return z & 0xff
}

/* ------------------------------ 矩阵绘制 ------------------------------ */

class QrBuilder {
  readonly version: number
  readonly size: number
  readonly modules: boolean[][]
  readonly isFunction: boolean[][]
  mask = -1

  constructor(version: number) {
    this.version = version
    this.size = version * 4 + 17
    this.modules = Array.from({ length: this.size }, () => new Array<boolean>(this.size).fill(false))
    this.isFunction = Array.from({ length: this.size }, () => new Array<boolean>(this.size).fill(false))
  }

  drawFunctionPatterns(): void {
    // 时序图案
    for (let i = 0; i < this.size; i++) {
      this.setFunctionModule(6, i, i % 2 === 0)
      this.setFunctionModule(i, 6, i % 2 === 0)
    }
    // 三个定位图案（含分隔符）
    this.drawFinderPattern(3, 3)
    this.drawFinderPattern(this.size - 4, 3)
    this.drawFinderPattern(3, this.size - 4)
    // 校正图案
    const positions = this.getAlignmentPatternPositions()
    const n = positions.length
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if ((i === 0 && j === 0) || (i === 0 && j === n - 1) || (i === n - 1 && j === 0)) continue
        this.drawAlignmentPattern(positions[i], positions[j])
      }
    }
    // 先占位格式信息，保证掩码试算时功能区已标记
    this.drawFormatBits(0)
    this.drawVersion()
  }

  private drawFinderPattern(x: number, y: number): void {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const dist = Math.max(Math.abs(dx), Math.abs(dy))
        const xx = x + dx
        const yy = y + dy
        if (xx >= 0 && xx < this.size && yy >= 0 && yy < this.size) {
          this.setFunctionModule(xx, yy, dist !== 2 && dist !== 4)
        }
      }
    }
  }

  private drawAlignmentPattern(x: number, y: number): void {
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        this.setFunctionModule(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1)
      }
    }
  }

  private getAlignmentPatternPositions(): number[] {
    if (this.version === 1) return []
    const numAlign = Math.floor(this.version / 7) + 2
    const step =
      this.version === 32
        ? 26
        : Math.floor((this.version * 4 + numAlign * 2 + 1) / (numAlign * 2 - 2)) * 2
    const result = [6]
    for (let pos = this.size - 7; result.length < numAlign; pos -= step) {
      result.splice(1, 0, pos)
    }
    return result
  }

  private drawFormatBits(mask: number): void {
    // 纠错等级 M 的格式位为 0b00，低 3 位是掩码编号
    const data = mask
    let rem = data
    for (let i = 0; i < 10; i++) {
      rem = (rem << 1) ^ ((rem >>> 9) * 0x537)
    }
    const bits = ((data << 10) | rem) ^ 0x5412

    for (let i = 0; i <= 5; i++) this.setFunctionModule(8, i, getBit(bits, i))
    this.setFunctionModule(8, 7, getBit(bits, 6))
    this.setFunctionModule(8, 8, getBit(bits, 7))
    this.setFunctionModule(7, 8, getBit(bits, 8))
    for (let i = 9; i < 15; i++) this.setFunctionModule(14 - i, 8, getBit(bits, i))

    // 第二份副本
    for (let i = 0; i < 8; i++) this.setFunctionModule(this.size - 1 - i, 8, getBit(bits, i))
    for (let i = 8; i < 15; i++) this.setFunctionModule(8, this.size - 15 + i, getBit(bits, i))
    // 固定的深色模块
    this.setFunctionModule(8, this.size - 8, true)
  }

  private drawVersion(): void {
    if (this.version < 7) return
    let rem = this.version
    for (let i = 0; i < 12; i++) {
      rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25)
    }
    const bits = (this.version << 12) | rem
    for (let i = 0; i < 18; i++) {
      const color = getBit(bits, i)
      const a = this.size - 11 + (i % 3)
      const b = Math.floor(i / 3)
      this.setFunctionModule(a, b, color)
      this.setFunctionModule(b, a, color)
    }
  }

  drawCodewords(data: Uint8Array): void {
    let i = 0
    for (let right = this.size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5
      for (let vert = 0; vert < this.size; vert++) {
        for (let j = 0; j < 2; j++) {
          const x = right - j
          const upward = ((right + 1) & 2) === 0
          const y = upward ? this.size - 1 - vert : vert
          if (!this.isFunction[y][x] && i < data.length * 8) {
            this.modules[y][x] = getBit(data[i >>> 3], 7 - (i & 7))
            i++
          }
        }
      }
    }
  }

  chooseMask(): void {
    let bestMask = 0
    let minPenalty = Infinity
    for (let mask = 0; mask < 8; mask++) {
      this.applyMask(mask)
      this.drawFormatBits(mask)
      const penalty = this.getPenaltyScore()
      if (penalty < minPenalty) {
        bestMask = mask
        minPenalty = penalty
      }
      this.applyMask(mask)
    }
    this.mask = bestMask
    this.applyMask(bestMask)
    this.drawFormatBits(bestMask)
  }

  private applyMask(mask: number): void {
    for (let y = 0; y < this.size; y++) {
      for (let x = 0; x < this.size; x++) {
        let invert: boolean
        switch (mask) {
          case 0: invert = (x + y) % 2 === 0; break
          case 1: invert = y % 2 === 0; break
          case 2: invert = x % 3 === 0; break
          case 3: invert = (x + y) % 3 === 0; break
          case 4: invert = (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; break
          case 5: invert = ((x * y) % 2) + ((x * y) % 3) === 0; break
          case 6: invert = (((x * y) % 2) + ((x * y) % 3)) % 2 === 0; break
          default: invert = (((x + y) % 2) + ((x * y) % 3)) % 2 === 0; break
        }
        if (invert && !this.isFunction[y][x]) this.modules[y][x] = !this.modules[y][x]
      }
    }
  }

  private getPenaltyScore(): number {
    const N1 = 3
    const N2 = 3
    const N3 = 40
    const N4 = 10
    let result = 0
    const size = this.size

    // 横向连续同色
    for (let y = 0; y < size; y++) {
      let runColor = false
      let runX = 0
      const history = [0, 0, 0, 0, 0, 0, 0]
      for (let x = 0; x < size; x++) {
        if (this.modules[y][x] === runColor) {
          runX++
          if (runX === 5) result += N1
          else if (runX > 5) result++
        } else {
          this.finderPenaltyAddHistory(runX, history)
          if (!runColor) result += this.finderPenaltyCountPatterns(history) * N3
          runColor = this.modules[y][x]
          runX = 1
        }
      }
      result += this.finderPenaltyTerminateAndCount(runColor, runX, history) * N3
    }

    // 纵向连续同色
    for (let x = 0; x < size; x++) {
      let runColor = false
      let runY = 0
      const history = [0, 0, 0, 0, 0, 0, 0]
      for (let y = 0; y < size; y++) {
        if (this.modules[y][x] === runColor) {
          runY++
          if (runY === 5) result += N1
          else if (runY > 5) result++
        } else {
          this.finderPenaltyAddHistory(runY, history)
          if (!runColor) result += this.finderPenaltyCountPatterns(history) * N3
          runColor = this.modules[y][x]
          runY = 1
        }
      }
      result += this.finderPenaltyTerminateAndCount(runColor, runY, history) * N3
    }

    // 2x2 同色块
    for (let y = 0; y < size - 1; y++) {
      for (let x = 0; x < size - 1; x++) {
        const color = this.modules[y][x]
        if (
          color === this.modules[y][x + 1] &&
          color === this.modules[y + 1][x] &&
          color === this.modules[y + 1][x + 1]
        ) {
          result += N2
        }
      }
    }

    // 深浅比例失衡
    let dark = 0
    for (const row of this.modules) {
      for (const color of row) if (color) dark++
    }
    const total = size * size
    const k = Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1
    result += k * N4
    return result
  }

  private finderPenaltyCountPatterns(history: number[]): number {
    const n = history[1]
    const core = n > 0 && history[2] === n && history[3] === n * 3 && history[4] === n && history[5] === n
    return (
      (core && history[0] >= n * 4 && history[6] >= n ? 1 : 0) +
      (core && history[6] >= n * 4 && history[0] >= n ? 1 : 0)
    )
  }

  private finderPenaltyTerminateAndCount(
    currentRunColor: boolean,
    currentRunLength: number,
    history: number[]
  ): number {
    if (currentRunColor) {
      this.finderPenaltyAddHistory(currentRunLength, history)
      currentRunLength = 0
    }
    currentRunLength += this.size
    this.finderPenaltyAddHistory(currentRunLength, history)
    return this.finderPenaltyCountPatterns(history)
  }

  private finderPenaltyAddHistory(currentRunLength: number, history: number[]): void {
    if (history[0] === 0) currentRunLength += this.size
    history.pop()
    history.unshift(currentRunLength)
  }

  private setFunctionModule(x: number, y: number, isDark: boolean): void {
    this.modules[y][x] = isDark
    this.isFunction[y][x] = true
  }
}

function getBit(value: number, index: number): boolean {
  return ((value >>> index) & 1) !== 0
}
