import { expect, test } from 'claude-code/testing'

import { blocks, spans } from './markdown'

// Each span as `styles:text`, so that a case reads on one line.
const shown = (text: string) =>
  spans(text)
    .map(s => {
      const styles = [
        s.isBold && 'bold',
        s.isItalic && 'italic',
        s.isStruck && 'struck',
        s.isCode && 'code',
        s.href !== undefined && `<${s.href}>`,
      ].filter(Boolean)

      return styles.length > 0 ? `${styles.join('+')}:${s.text}` : s.text
    })
    .join(' | ')

const SPANS: [name: string, source: string, drawn: string][] = [
  ['a link to a file', '[f](src/a.ts:3)', '<src/a.ts:3>:f'],
  ['a link with parentheses', '[w](https://e.org/a_(b)).', '<https://e.org/a_(b)>:w | .'],
  ['a link with a title', '[w](https://e.org "Başlık")', '<https://e.org>:w'],
  ['code in a link', '[`a[0]`](a.ts)', 'code+<a.ts>:a[0]'],
  ['underscore styles', '__kalın__ _italik_', 'bold:kalın |   | italic:italik'],
  ['struck text', '~~eski~~ yeni', 'struck:eski |  yeni'],
  ['bold italic', '***x***', 'bold+italic:x'],
  ['italic in bold', '**a *b***', 'bold:a  | bold+italic:b'],
  ['bold in italic', '*a **b** c*', 'italic:a  | bold+italic:b | italic: c'],
  ['bold over two lines', '**iki\nsatır**', 'bold:iki\nsatır'],
  ['a suffix after bold', '**dosya**yı aç', 'bold:dosya | yı aç'],
  ['code in bold', '**`a*b` kalın**', 'bold+code:a*b | bold: kalın'],
  ['escapes', '\\*yıldız\\* a\\_b', '*yıldız* a_b'],
  ['a backslash that escapes nothing', 'C:\\dizin', 'C:\\dizin'],
  ['code between double backticks', '``a`b`` ve `` ` ``', 'code:a`b |  ve  | code:`'],
  ['stars in code', '`**a**`', 'code:**a**'],
  ['names with underscores', 'snake_case_ad, çok_güzel_ad', 'snake_case_ad, çok_güzel_ad'],
  ['a bare URL', 'https://x.com/_a_/b', 'https://x.com/_a_/b'],
  ['file globs', 'src/**/*.ts ve lib/**/*.js, a/*.ts, b/*.js', 'src/**/*.ts ve lib/**/*.js, a/*.ts, b/*.js'],
  ['bold words around a slash', '**Evet**/**Hayır**', 'bold:Evet | / | bold:Hayır'],
  ['lone marks', '2 * 3 * 4, *.ts ve *.js, ~5, **açık', '2 * 3 * 4, *.ts ve *.js, ~5, **açık'],
]

for (const [name, source, drawn] of SPANS) {
  test(`spans: ${name}`, async () => {
    expect(shown(source)).toBe(drawn)
  })
}

test('spans: marks that never close stay fast', async () => {
  const start = Date.now()

  for (const mark of ['**a ', '*a ', '_a ', '[', '[a](', '`a ``b ', '~~a ']) {
    spans(mark.repeat(20_000 / mark.length))
  }
  expect(Date.now() - start < 2000).toBe(true)
})

test('blocks: a table without outer pipes is whole', async () => {
  const table = 'a | b\n--- | :-:\n1 | 2'
  expect(blocks(`Tablo:\n${table}\n\nson`)).toEqual([
    { kind: 'paragraph', text: 'Tablo:' },
    { kind: 'raw', text: table },
    { kind: 'paragraph', text: 'son' },
  ])
})

test('blocks: a pipe in a sentence is not a table', async () => {
  expect(blocks('a | b\nc')).toEqual([{ kind: 'paragraph', text: 'a | b\nc' }])
})

test('blocks: an indented paragraph stays in its list item', async () => {
  expect(blocks('- a\n\n  devam\n  eder\n- b\n\nson')).toEqual([
    {
      kind: 'list',
      items: [
        { indent: 0, marker: '-', text: 'a\n\ndevam\neder' },
        { indent: 0, marker: '-', text: 'b' },
      ],
    },
    { kind: 'paragraph', text: 'son' },
  ])
})

test('blocks: a year that starts a line of a paragraph is no list', async () => {
  const text = 'Bu özellik\n2026. yılda çıktı'
  expect(blocks(text)).toEqual([{ kind: 'paragraph', text }])
})

test('blocks: a rule with spaces is a rule', async () => {
  expect(blocks('* * *')).toEqual([{ kind: 'raw', text: '* * *' }])
})

test('blocks: a list item ends the quote above it', async () => {
  expect(blocks('> q\n- a').map(b => b.kind)).toEqual(['raw', 'list'])
})

test('blocks: the hashes that close a heading are dropped', async () => {
  expect(blocks('## C# nedir ##\n# C#')).toEqual([
    { kind: 'heading', text: 'C# nedir' },
    { kind: 'heading', text: 'C#' },
  ])
})
