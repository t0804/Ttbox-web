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
import Base64Url from '../pages/Base64Url.vue'
import Calculator from '../pages/Calculator.vue'
import HashCalc from '../pages/HashCalc.vue'
import QrGenerator from '../pages/QrGenerator.vue'
import RegexTester from '../pages/RegexTester.vue'
import TextDiff from '../pages/TextDiff.vue'
import TimestampConverter from '../pages/TimestampConverter.vue'
import ColorPicker from '../pages/ColorPicker.vue'
import TextStats from '../pages/TextStats.vue'
import JwtDecoder from '../pages/JwtDecoder.vue'
import LivePhoto from '../pages/LivePhoto.vue'

export const plugins: Plugin[] = [
  {
    id: 'json-formatter',
    name: 'JSON格式化',
    version: '1.0.0',
    icon: '📄',
    description: '格式化、压缩、校验 JSON',
    component: JsonFormatter
  },
  {
    id: 'base64-url',
    name: 'Base64/URL编解码',
    version: '1.0.0',
    icon: '🔐',
    description: 'Base64 和 URL 编码解码',
    component: Base64Url
  },
  {
    id: 'calculator',
    name: '计算器',
    version: '1.0.0',
    icon: '🔢',
    description: '数学表达式计算',
    component: Calculator
  },
  {
    id: 'hash-calc',
    name: '哈希计算',
    version: '1.0.0',
    icon: '#️⃣',
    description: 'MD5/SHA 哈希计算',
    component: HashCalc
  },
  {
    id: 'qr-generator',
    name: '二维码生成',
    version: '1.0.0',
    icon: '📱',
    description: '生成二维码并保存',
    component: QrGenerator
  },
  {
    id: 'regex-tester',
    name: '正则测试器',
    version: '1.0.0',
    icon: '🔍',
    description: '正则表达式匹配测试',
    component: RegexTester
  },
  {
    id: 'text-diff',
    name: '文本对比',
    version: '1.0.0',
    icon: '📝',
    description: '实时逐字文本差异对比',
    component: TextDiff
  },
  {
    id: 'timestamp-converter',
    name: '时间戳转换',
    version: '1.0.0',
    icon: '⏱️',
    description: 'Unix 时间戳与日期互转',
    component: TimestampConverter
  },
  {
    id: 'color-picker',
    name: '颜色选择器',
    version: '1.0.0',
    icon: '🎨',
    description: '取色、HEX/RGB/HSL 转换',
    component: ColorPicker
  },
  {
    id: 'text-stats',
    name: '文本统计',
    version: '1.0.0',
    icon: '📊',
    description: '字数、行数、中英文统计',
    component: TextStats
  },
  {
    id: 'jwt-decoder',
    name: 'JWT 解码器',
    version: '1.0.0',
    icon: '🔑',
    description: '解码 JWT Token 查看 Header/Payload',
    component: JwtDecoder
  },
  {
    id: 'live-photo',
    name: '视频转 Live 图',
    version: '1.0.0',
    icon: '🎞️',
    description: '视频片段转 iPhone 实况照片（JPG+MOV）',
    component: LivePhoto
  }
]
