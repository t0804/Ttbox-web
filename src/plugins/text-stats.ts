export interface TextStats {
  characters: number
  charactersNoSpace: number
  words: number
  sentences: number
  paragraphs: number
  lines: number
  chinese: number
  english: number
  numbers: number
  punctuation: number
}

export function analyzeText(text: string): TextStats {
  if (!text) {
    return { characters: 0, charactersNoSpace: 0, words: 0, sentences: 0, paragraphs: 0, lines: 0, chinese: 0, english: 0, numbers: 0, punctuation: 0 }
  }

  const characters = text.length
  const charactersNoSpace = text.replace(/\s/g, '').length
  const lines = text.split('\n').length
  const paragraphs = text.split(/\n\s*\n/).filter(p => p.trim()).length || (text.trim() ? 1 : 0)
  const sentences = text.split(/[。！？.!?]+/).filter(s => s.trim()).length

  const chinese = (text.match(/[\u4e00-\u9fff]/g) || []).length
  const english = (text.match(/[a-zA-Z]+/g) || []).length
  const numbers = (text.match(/\d+/g) || []).length
  const punctuation = (text.match(/[^\w\s\u4e00-\u9fff]/g) || []).length

  const words = chinese + english + numbers

  return { characters, charactersNoSpace, words, sentences, paragraphs, lines, chinese, english, numbers, punctuation }
}
