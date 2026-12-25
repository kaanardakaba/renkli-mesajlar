import { expect, test } from 'claude-code/testing'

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
