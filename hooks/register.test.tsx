import { expect, test } from 'claude-code/testing'

import { color } from './colors'
import { blocks, spans } from './markdown'

const REPLY = [
  'Merhaba **kalın** ve `kod`, [bağ](https://example.com).',
  '',
  '- bir',
  '  - iki',
  '1. üç',
  '',
  '```ts',
  'const a = 1',
  '',
  'const b = 2',
  '```',
  '',
  '| a | b |',
  '| - | - |',
  '| 1 | 2 |',
].join('\n')

test('a reply is split with its fences and tables whole', async () => {
  const split = blocks(REPLY)
  expect(split.map(b => b.kind).join(' ')).toBe('paragraph list raw raw')
  const fence = split[2]
  expect(fence?.kind === 'raw' && fence.text.includes('const b = 2\n```')).toBe(true)
  expect(spans('2 * 3 * 4 a_b').length).toBe(1)
})

test('a reply is drawn in its own colors', async ($, on) => {
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)

    return <Text>engine</Text>
  })

  const ui = await $.ui.mount({
    plugin: 'renkli-mesajlar',
    component: 'AssistantMessage',
    requestId: 'r1',
    surface: 'terminal',
    props: { text: REPLY, isFirstOfReply: true },
  })

  const box = await ui.find({ type: 'Box' })
  expect(box?.props.backgroundColor).toBe('#1c1628')
  const line = await ui.find({ type: 'Text', text: /Merhaba/ })
  expect(line?.props.color).toBe('#d8c7ff')
  expect(line?.text).toBe('Merhaba kalın ve kod, bağ.')
  expect((await ui.find({ type: 'Markdown' }))?.props.text).toMatch(/const a/)
  await ui.unmount()
})

test('styles, file links and item paragraphs are drawn', async $ => {
  const ui = await $.ui.mount({
    plugin: 'renkli-mesajlar',
    component: 'AssistantMessage',
    requestId: 'r1',
    surface: 'terminal',
    props: { text: '***ki*** ~~us~~ **`kod`** [f](src/a.ts:3)\n\n- bir\n\n  devam', isFirstOfReply: true },
  })

  const both = await ui.find({ type: 'Text', text: /^ki$/ })
  expect(both?.props.bold).toBe(true)
  expect(both?.props.italic).toBe(true)
  expect((await ui.find({ type: 'Text', text: /^us$/ }))?.props.strikethrough).toBe(true)
  expect((await ui.find({ type: 'Text', text: /^kod$/ }))?.props.color).toBe('#5eead4')
  expect((await ui.find({ type: 'Link' }))?.props.href).toBe('src/a.ts:3')
  expect((await ui.find({ type: 'Text', text: /^devam$/ }))?.props.color).toBe('#d8c7ff')
  await ui.unmount()
})

// The engine refuses a tree with these, and would then draw the message itself.
const REFUSED: [name: string, text: string, drawn: string][] = [
  ['terminal colors', 'selam \u001b[31mkırmızı\u001b[0m', 'selam kırmızı'],
  ['control characters', 'selam\u0007\u0000\u009b', 'selam'],
]

for (const component of ['AssistantMessage', 'UserMessage'] as const) {
  for (const [name, text, drawn] of REFUSED) {
    test(`${component}: ${name} are left out`, async $ => {
      const site = { plugin: 'renkli-mesajlar', requestId: 'c1', surface: 'terminal' } as const
      const ui =
        component === 'UserMessage'
          ? await $.ui.mount({
              ...site,
              component,
              props: { text, origin: { kind: 'composer' }, isExpanded: false },
            })
          : await $.ui.mount({ ...site, component, props: { text, isFirstOfReply: true } })

      const line = await ui.find({ type: 'Text', text: /selam/ })
      expect(line?.text).toBe(drawn)
      await ui.unmount()
    })
  }
}

test('a link too long for the engine is drawn as its text', async $ => {
  const ui = await $.ui.mount({
    plugin: 'renkli-mesajlar',
    component: 'AssistantMessage',
    requestId: 'r1',
    surface: 'terminal',
    props: { text: `bak: [bağ](https://example.com/${'x'.repeat(3000)})`, isFirstOfReply: true },
  })
  const line = await ui.find({ type: 'Text', text: /bak/ })
  expect(line?.text).toBe('bak: bağ')
  expect(line?.props.color).toBe('#d8c7ff')
  await ui.unmount()
})

for (const [kind, drawn] of [['composer', 'selam'], ['peer', 'engine']] as const) {
  test(`a ${kind} message is drawn as ${drawn}`, async ($, on) => {
    on('ui.render', ($, e) => {
      const { Text } = $.ui.resolve(e)

      return <Text>engine</Text>
    })

    const ui = await $.ui.mount({
      plugin: 'renkli-mesajlar',
      component: 'UserMessage',
      requestId: 'u1',
      surface: 'terminal',
      props: { text: 'selam', origin: { kind }, isExpanded: false },
    })

    const line = await ui.find({ type: 'Text', text: /selam|engine/ })
    expect(line?.text).toBe(drawn)
    expect(line?.props.color).toBe(kind === 'composer' ? '#ff4d5e' : undefined)
    await ui.unmount()
  })
}

test('a color is read as hex, name or none, else the default', async () => {
  expect(color('#ABC', 'lila')).toBe('#abc')
  expect(color(' Kırmızı ', 'lila')).toBe('#ff4d5e')
  expect(color('SARI', 'lila')).toBe('#ffe066')
  expect(color('yok', 'lila')).toBe(undefined)
  expect(color('mavimsi', 'lila')).toBe('#d8c7ff')
  expect(color(undefined, 'yok')).toBe(undefined)
})

// Many terminal fonts lack the likes of ❯ and ⏺, and show a question mark.
test('the marks beside messages are ones every terminal font has', async $ => {
  const site = { plugin: 'renkli-mesajlar', requestId: 'm1', surface: 'terminal' } as const
  const mine = await $.ui.mount({
    ...site,
    component: 'UserMessage',
    props: { text: 'selam', origin: { kind: 'composer' }, isExpanded: false },
  })
  expect((await mine.find({ type: 'Text' }))?.text).toBe('>')
  await mine.unmount()

  const reply = await $.ui.mount({
    ...site,
    component: 'AssistantMessage',
    props: { text: 'merhaba', isFirstOfReply: true },
  })
  expect((await reply.find({ type: 'Text' }))?.text).toBe('•')
  await reply.unmount()
})

test('a color name is read in English too, in any case', async () => {
  expect(color('red', 'lilac')).toBe('#ff4d5e')
  expect(color('PINK', 'lilac')).toBe('#ff8ad8')
  expect(color('Grey', 'lilac')).toBe(color('gri', 'lilac'))
  expect(color('NONE', 'lilac')).toBe(undefined)
  expect(color('bluish', 'lilac')).toBe('#d8c7ff')
})

const CHOSEN = {
  mesaj_yazi: 'mavi',
  mesaj_arka_plan: 'siyah',
  mesaj_kalin: false,
  yanit_yazi: 'yok',
  yanit_arka_plan: 'yok',
}

test("the person's choices are drawn", { options: CHOSEN }, async ($, on) => {
  const site = { plugin: 'renkli-mesajlar', surface: 'terminal' } as const
  const mine = await $.ui.mount({
    ...site,
    component: 'UserMessage',
    requestId: 'u1',
    props: { text: 'selam', origin: { kind: 'composer' }, isExpanded: false },
  })
  const line = await mine.find({ type: 'Text', text: /selam/ })
  expect(line?.props.color).toBe('#6cb6ff')
  expect(line?.props.bold).toBe(false)
  expect((await mine.find({ type: 'Box' }))?.props.backgroundColor).toBe('#000000')
  await mine.unmount()

  const reply = await $.ui.mount({
    ...site,
    component: 'AssistantMessage',
    requestId: 'r1',
    props: { text: 'merhaba', isFirstOfReply: true },
  })
  expect((await reply.find({ type: 'Text', text: /merhaba/ }))?.props.color).toBe(undefined)
  expect((await reply.find({ type: 'Box' }))?.props.backgroundColor).toBe(undefined)
  await reply.unmount()
})
