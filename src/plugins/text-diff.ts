export function diffText(oldText: string, newText: string): DiffLine[] {
  const oldLines = oldText.split('\n')
  const newLines = newText.split('\n')
  const lcs = computeLCS(oldLines, newLines)
  const result: DiffLine[] = []
  let oi = 0, ni = 0, li = 0

  while (oi < oldLines.length || ni < newLines.length) {
    if (li < lcs.length && oi < oldLines.length && oldLines[oi] === lcs[li] && ni < newLines.length && newLines[ni] === lcs[li]) {
      result.push({ type: 'equal', text: oldLines[oi] })
      oi++; ni++; li++
    } else if (ni >= newLines.length || (oi < oldLines.length && (li >= lcs.length || oldLines[oi] !== lcs[li]))) {
      result.push({ type: 'removed', text: oldLines[oi] })
      oi++
    } else {
      result.push({ type: 'added', text: newLines[ni] })
      ni++
    }
  }
  return result
}

export interface DiffLine {
  type: 'equal' | 'added' | 'removed'
  text: string
}

function computeLCS(a: string[], b: string[]): string[] {
  const m = a.length, n = b.length
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0))
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1])
    }
  }
  const result: string[] = []
  let i = m, j = n
  while (i > 0 && j > 0) {
    if (a[i - 1] === b[j - 1]) { result.unshift(a[i - 1]); i--; j-- }
    else if (dp[i - 1][j] > dp[i][j - 1]) i--
    else j--
  }
  return result
}
