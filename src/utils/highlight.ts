/**
 * 轻量语法高亮：把代码转成带 token span 的 HTML 字符串。
 *
 * 不引入第三方高亮库，覆盖常见语言的关键字/字符串/注释/数字/函数名。
 * 所有文本都会先做 HTML 转义，可安全用于 v-html。
 */

type TokenClass = 'comment' | 'string' | 'number' | 'keyword' | 'function' | 'punctuation'

const KEYWORDS: Record<string, string[]> = {
  python: [
    'def', 'class', 'import', 'from', 'return', 'if', 'elif', 'else', 'for', 'while', 'try',
    'except', 'finally', 'with', 'as', 'lambda', 'yield', 'async', 'await', 'pass', 'break',
    'continue', 'global', 'nonlocal', 'raise', 'assert', 'del', 'in', 'is', 'not', 'and', 'or',
    'None', 'True', 'False'
  ],
  javascript: [
    'const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'while', 'do', 'switch',
    'case', 'break', 'continue', 'new', 'class', 'extends', 'import', 'export', 'default',
    'async', 'await', 'try', 'catch', 'finally', 'throw', 'typeof', 'instanceof', 'this',
    'null', 'undefined', 'true', 'false', 'of', 'in', 'delete', 'void', 'yield', 'static', 'get', 'set'
  ],
  typescript: [
    'const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'while', 'do', 'switch',
    'case', 'break', 'continue', 'new', 'class', 'extends', 'implements', 'import', 'export',
    'default', 'async', 'await', 'try', 'catch', 'finally', 'throw', 'typeof', 'instanceof',
    'this', 'null', 'undefined', 'true', 'false', 'interface', 'type', 'enum', 'public',
    'private', 'protected', 'readonly', 'as', 'from', 'of', 'in', 'void', 'keyof', 'declare'
  ],
  vue: [
    'template', 'script', 'style', 'setup', 'lang', 'export', 'default', 'import', 'from',
    'const', 'let', 'function', 'return', 'if', 'else', 'defineProps', 'defineEmits', 'ref', 'computed'
  ],
  sql: [
    'select', 'from', 'where', 'join', 'left', 'right', 'inner', 'outer', 'on', 'group', 'by',
    'order', 'limit', 'offset', 'insert', 'into', 'values', 'update', 'set', 'delete', 'create',
    'table', 'index', 'drop', 'alter', 'and', 'or', 'not', 'null', 'as', 'distinct', 'count',
    'sum', 'avg', 'min', 'max', 'having', 'union', 'case', 'when', 'then', 'else', 'end',
    'primary', 'key', 'foreign', 'references', 'default', 'desc', 'asc', 'like', 'between'
  ],
  json: ['true', 'false', 'null'],
  shell: [
    'if', 'then', 'else', 'fi', 'for', 'do', 'done', 'while', 'function', 'echo', 'export',
    'cd', 'ls', 'grep', 'awk', 'sed', 'cat', 'curl', 'git', 'npm', 'python', 'pip', 'sudo',
    'rm', 'cp', 'mv', 'mkdir', 'chmod', 'source', 'set', 'local', 'exit'
  ],
  java: [
    'public', 'private', 'protected', 'class', 'interface', 'extends', 'implements', 'static',
    'final', 'void', 'int', 'long', 'double', 'float', 'boolean', 'char', 'String', 'new',
    'return', 'if', 'else', 'for', 'while', 'try', 'catch', 'finally', 'throw', 'throws',
    'import', 'package', 'this', 'super', 'null', 'true', 'false'
  ],
  csharp: [
    'public', 'private', 'protected', 'internal', 'class', 'interface', 'struct', 'enum',
    'static', 'readonly', 'void', 'int', 'long', 'double', 'float', 'bool', 'string', 'var',
    'new', 'return', 'if', 'else', 'for', 'foreach', 'while', 'try', 'catch', 'finally',
    'throw', 'using', 'namespace', 'this', 'base', 'null', 'true', 'false', 'async', 'await'
  ],
  cpp: [
    'include', 'define', 'if', 'else', 'for', 'while', 'do', 'switch', 'case', 'break',
    'continue', 'return', 'class', 'struct', 'public', 'private', 'protected', 'virtual',
    'static', 'const', 'void', 'int', 'long', 'double', 'float', 'bool', 'char', 'new',
    'delete', 'namespace', 'using', 'template', 'typename', 'nullptr', 'true', 'false'
  ],
  go: [
    'package', 'import', 'func', 'var', 'const', 'type', 'struct', 'interface', 'map',
    'chan', 'go', 'defer', 'return', 'if', 'else', 'for', 'range', 'switch', 'case', 'break',
    'continue', 'select', 'nil', 'true', 'false', 'make', 'new'
  ],
  rust: [
    'fn', 'let', 'mut', 'const', 'static', 'struct', 'enum', 'trait', 'impl', 'pub', 'use',
    'mod', 'match', 'if', 'else', 'for', 'while', 'loop', 'return', 'break', 'continue',
    'async', 'await', 'move', 'self', 'Self', 'crate', 'super', 'where', 'as', 'in', 'ref',
    'true', 'false', 'Some', 'None', 'Ok', 'Err'
  ],
  yaml: ['true', 'false', 'null'],
  css: ['important', 'media', 'import', 'keyframes', 'from', 'to', 'and', 'not']
}

const ALIASES: Record<string, string> = {
  js: 'javascript',
  ts: 'typescript',
  py: 'python',
  sh: 'shell',
  bash: 'shell',
  'c#': 'csharp',
  cs: 'csharp',
  'c++': 'cpp',
  rs: 'rust',
  golang: 'go',
  yml: 'yaml'
}

const DEFAULT_COMMENT = /\/\/[^\n]*|\/\*[\s\S]*?\*\//
const DEFAULT_STRING = /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`/

const COMMENTS: Record<string, RegExp> = {
  python: /#[^\n]*/,
  shell: /#[^\n]*/,
  yaml: /#[^\n]*/,
  sql: /--[^\n]*|\/\*[\s\S]*?\*\//,
  default: DEFAULT_COMMENT
}

const STRINGS: Record<string, RegExp> = {
  python: /"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/,
  sql: /'(?:''|[^'])*'|"(?:""|[^"])*"/,
  default: DEFAULT_STRING
}

export function normalizeLanguage(language: string): string {
  const value = (language || 'text').trim().toLowerCase()
  return ALIASES[value] || value
}

export function highlightCode(code: string, language: string): string {
  const lang = normalizeLanguage(language)
  const keywords = KEYWORDS[lang]
  if (!keywords) return escapeHtml(code)

  const specs: Array<{ cls: TokenClass; re: RegExp }> = []

  const commentPattern = lang === 'json' ? undefined : COMMENTS[lang] || DEFAULT_COMMENT
  if (commentPattern) specs.push({ cls: 'comment', re: commentPattern })

  specs.push({ cls: 'string', re: STRINGS[lang] || STRINGS.default })
  specs.push({ cls: 'number', re: /\b(?:0[xX][0-9a-fA-F]+|\d+(?:\.\d+)?)\b/ })

  if (keywords.length) {
    const keywordPattern = new RegExp(`\\b(?:${keywords.join('|')})\\b`)
    specs.push({ cls: 'keyword', re: keywordPattern })
  }

  specs.push({ cls: 'function', re: /\b[A-Za-z_$][\w$]*(?=\s*\()/ })
  specs.push({ cls: 'punctuation', re: /[{}()\[\];,.:=+*/%<>!&|?-]+/ })

  const flags = lang === 'sql' ? 'gi' : 'g'
  const combined = new RegExp(specs.map((spec) => `(${spec.re.source})`).join('|'), flags)

  let result = ''
  let lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = combined.exec(code)) !== null) {
    if (match.index > lastIndex) {
      result += escapeHtml(code.slice(lastIndex, match.index))
    }

    let cls: TokenClass = 'punctuation'
    for (let index = 0; index < specs.length; index++) {
      if (match[index + 1] !== undefined) {
        cls = specs[index].cls
        break
      }
    }

    result += `<span class="tok-${cls}">${escapeHtml(match[0])}</span>`
    lastIndex = combined.lastIndex
    if (match[0].length === 0) combined.lastIndex++
  }

  result += escapeHtml(code.slice(lastIndex))
  return result
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}
