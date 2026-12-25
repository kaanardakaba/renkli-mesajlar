// The small part of markdown the mod colors itself. Whatever it does not know
// (code fences, tables, quotes) is a `raw` block, drawn by the engine.
export type Span =
  | { kind: 'text' | 'bold' | 'italic' | 'code'; text: string }
  | { kind: 'link'; text: string; href: string }

export type Block =
  | { kind: 'raw'; text: string }
  | { kind: 'heading'; text: string }
  | { kind: 'paragraph'; text: string }
  | { kind: 'list'; items: { indent: number; marker: string; text: string }[] }

const SPAN =
  /`([^`\n]+)`|\*\*(.+?)\*\*|\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)|(?<![\w*])\*([^\s*][^*\n]*)\*(?![\w*])/g
const FENCE = /^\s*(`{3,}|~{3,})/
const ITEM = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/
const HEADING = /^#{1,6}\s+(.*)$/
const RAW = /^\s*(\||>|<|(-{3,}|\*{3,}|_{3,})\s*$)/

export function spans(text: string): Span[] {
  const out: Span[] = []
  let from = 0

  for (const m of text.matchAll(SPAN)) {
    if (m.index > from) {
      out.push({ kind: 'text', text: text.slice(from, m.index) })
    }

    if (m[1] !== undefined) {
      out.push({ kind: 'code', text: m[1] })
    } else if (m[2] !== undefined) {
      out.push({ kind: 'bold', text: m[2].replace(/`/g, '') })
    } else if (m[3] !== undefined && m[4] !== undefined) {
      out.push({ kind: 'link', text: m[3], href: m[4] })
    } else if (m[5] !== undefined) {
      out.push({ kind: 'italic', text: m[5] })
    }
    from = m.index + m[0].length
  }

  if (from < text.length) {
    out.push({ kind: 'text', text: text.slice(from) })
  }

  return out
}

export function blocks(source: string): Block[] {
  const out: Block[] = []
  const lines = source.split('\n')
  let isOpen = false // whether the next line may join the last block
  let fence: string | null = null

  for (const line of lines) {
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
    const item = ITEM.exec(line)

    if (heading) {
      out.push({ kind: 'heading', text: heading[1] ?? '' })
      isOpen = false
    } else if (isOpen && last?.kind === 'raw') {
      last.text += `\n${line}`
    } else if (RAW.test(line)) {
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
    } else if (isOpen && last?.kind === 'paragraph') {
      last.text += `\n${line}`
    } else {
      out.push({ kind: 'paragraph', text: line })
      isOpen = true
    }
  }

  return out
}
