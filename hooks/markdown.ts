// The small part of markdown the mod colors itself. Whatever it does not know
// (code fences, tables, quotes) is a `raw` block, drawn by the engine.
type Style = { isBold?: true; isItalic?: true; isStruck?: true; href?: string }

export type Span = Style & { text: string; isCode?: true }

export type Block =
  | { kind: 'raw'; text: string }
  | { kind: 'heading'; text: string }
  | { kind: 'paragraph'; text: string }
  | { kind: 'list'; items: { indent: number; marker: string; text: string }[] }

// What starts at one place in a line. Each is sticky: `at` sets where.
const ESCAPE = /\\([!-/:-@[-`{-~])/y
const CODE = /(`+)(?!`)([\s\S]*?[^`])\1(?!`)/y
const TICKS = /`+/y
const LINK =
  /\[((?:`[^`]*`|\\.|[^[\]`\\])+)\]\(((?:\\.|[^\s()\\]|\([^\s()]*\))+)(?:\s+"[^"]*")?\)/y
const URL_TEXT = /https?:\/\/[^\s<>)`*]*[^\s<>)`*_~]/y
const MARKS = /\*+|_+|~+/y

const STYLES: Record<string, Style> = {
  '*': { isItalic: true },
  _: { isItalic: true },
  '**': { isBold: true },
  __: { isBold: true },
  '***': { isBold: true, isItalic: true },
  ___: { isBold: true, isItalic: true },
  '~~': { isStruck: true },
}

const FENCE = /^\s*(`{3,}|~{3,})/
const ITEM = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/
const HEADING = /^#{1,6}\s+(.*?)(?:\s+#+)?\s*$/
const TABLE_RULE = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)+\|?\s*$/
const RAW = /^\s*(\||>|<|([-*_])(\s*\2){2,}\s*$)/

const at = (pattern: RegExp, text: string, from: number) => {
  pattern.lastIndex = from

  return pattern.exec(text)
}

const isWord = (char: string | undefined) => char !== undefined && /[\p{L}\p{N}]/u.test(char)
const isSpace = (char: string | undefined) => char === undefined || /\s/.test(char)

// Whether a mark must not touch a word on its outer side, as in `2*3` or `a_b`.
const isLoneMark = (mark: string) => mark === '*' || mark.startsWith('_')

// Whether stars are part of a path, as in `src/**/*.ts`, and mark nothing.
const isGlob = (before: string | undefined, after: string | undefined) =>
  before === '/' && (after === '/' || after === '.')

// Where the content that `mark` opened before `from` ends, or -1.
function closing(text: string, mark: string, from: number): number {
  let i = from

  while (i < text.length) {
    const skipped =
      at(ESCAPE, text, i) ?? at(CODE, text, i) ?? at(TICKS, text, i) ?? at(URL_TEXT, text, i)

    if (skipped) {
      i += skipped[0].length
      continue
    }
    const run = at(MARKS, text, i)?.[0]

    if (run === undefined) {
      i += 1
      continue
    }
    const end = i + run.length
    // A run of three also closes a mark inside this one: `**a *b***`.
    const isLongEnough = run.length === mark.length || (run.length === 3 && mark.length < 3)

    if (
      run[0] === mark[0] &&
      isLongEnough &&
      !isSpace(text[i - 1]) &&
      !isGlob(text[i - 1], text[end]) &&
      !(isLoneMark(mark) && isWord(text[end]))
    ) {
      return end - mark.length
    }
    i = end
  }

  return -1
}

export function spans(text: string, style: Style = {}): Span[] {
  const out: Span[] = []
  const unclosed = new Set<string>() // marks with no end ahead, not looked for again
  let plain = ''
  let i = 0

  const flush = () => {
    if (plain !== '') {
      out.push({ ...style, text: plain })
      plain = ''
    }
  }

  while (i < text.length) {
    const escape = at(ESCAPE, text, i)

    if (escape) {
      plain += escape[1]
      i += escape[0].length
      continue
    }
    const code = at(CODE, text, i)

    if (code) {
      flush()
      // One space on each side only keeps the backticks apart.
      out.push({ ...style, isCode: true, text: (code[2] ?? '').replace(/^ (.*\S.*) $/s, '$1') })
      i += code[0].length
      continue
    }
    const link = at(LINK, text, i)

    if (link) {
      flush()
      const href = (link[2] ?? '').replace(/\\([()])/g, '$1')
      out.push(...spans(link[1] ?? '', { ...style, href }))
      i += link[0].length
      continue
    }
    const mark = at(MARKS, text, i)?.[0]
    const added = mark === undefined ? undefined : STYLES[mark]

    if (
      mark !== undefined &&
      added !== undefined &&
      !unclosed.has(mark) &&
      !isSpace(text[i + mark.length]) &&
      !isGlob(text[i - 1], text[i + mark.length]) &&
      !(isLoneMark(mark) && isWord(text[i - 1]))
    ) {
      const from = i + mark.length
      const end = closing(text, mark, from)

      if (end !== -1) {
        flush()
        out.push(...spans(text.slice(from, end), { ...style, ...added }))
        i = end + mark.length
        continue
      }
      unclosed.add(mark)
    }
    const kept = mark ?? (at(TICKS, text, i) ?? at(URL_TEXT, text, i))?.[0] ?? text.charAt(i)
    plain += kept
    i += kept.length
  }
  flush()

  return out
}

// Whether a line after a blank one is indented enough to belong to the item.
const isWithin = (line: string, item?: { indent: number }) =>
  item !== undefined && line.search(/\S/) >= item.indent + 2

// The text without what a drawing may not hold: escape sequences and control
// characters other than tabs and line ends.
export const printable = (text: string) =>
  text
    .replace(/\u001b\[[0-?]*[ -/]*[@-~]/g, '')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/g, '')

export function blocks(source: string): Block[] {
  const out: Block[] = []
  const lines = source.split('\n')
  let isOpen = false // whether the next line may join the last block
  let fence: string | null = null

  for (const [index, line] of lines.entries()) {
    const last = out.at(-1)

    if (fence !== null && last?.kind === 'raw') {
      last.text += `\n${line}`

      if (line.trim().startsWith(fence) && /^[`~]+$/.test(line.trim())) {
        fence = null
        isOpen = false
      }
      continue
    }
    const opened = FENCE.exec(line)

    if (opened?.[1] !== undefined) {
      fence = opened[1]
      out.push({ kind: 'raw', text: line })
      continue
    }

    if (line.trim() === '') {
      isOpen = false
      continue
    }
    const heading = HEADING.exec(line)
    const marked = ITEM.exec(line)
    // As in markdown, a number inside a paragraph starts a list only from 1.
    const number = /^\d+/.exec(marked?.[2] ?? '')?.[0]
    const isProse =
      isOpen && last?.kind === 'paragraph' && number !== undefined && number !== '1'
    const item = isProse ? null : marked

    if (heading) {
      out.push({ kind: 'heading', text: heading[1] ?? '' })
      isOpen = false
    } else if (isOpen && last?.kind === 'raw' && !item) {
      last.text += `\n${line}`
    } else if (RAW.test(line) || (line.includes('|') && TABLE_RULE.test(lines[index + 1] ?? ''))) {
      out.push({ kind: 'raw', text: line })
      isOpen = true
    } else if (item) {
      const entry = {
        indent: (item[1] ?? '').length,
        marker: /\d/.test(item[2] ?? '') ? (item[2] ?? '') : '-',
        text: item[3] ?? '',
      }

      if (last?.kind === 'list') {
        last.items.push(entry)
      } else {
        out.push({ kind: 'list', items: [entry] })
      }
      isOpen = true
    } else if (isOpen && last?.kind === 'list') {
      const tail = last.items.at(-1)

      if (tail) {
        tail.text += `\n${line.trim()}`
      }
    } else if (last?.kind === 'list' && isWithin(line, last.items.at(-1))) {
      const tail = last.items.at(-1)

      if (tail) {
        tail.text += `\n\n${line.trim()}`
      }
      isOpen = true
    } else if (isOpen && last?.kind === 'paragraph') {
      last.text += `\n${line}`
    } else {
      out.push({ kind: 'paragraph', text: line })
      isOpen = true
    }
  }

  return out
}
