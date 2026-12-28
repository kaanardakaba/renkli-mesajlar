import type { Register } from 'claude-code'

import { look } from './colors'
import { blocks, printable, spans } from './markdown'

const LONGEST_DRAWN = 20_000
const LONGEST_HREF = 2048 // the engine refuses a longer one

export const register: Register = (on, options) => {
  const { personText, personBackground, isPersonBold, replyText, replyBackground, replyCode } =
    look(options)
  // A prop left out, not one set to undefined, is what means the terminal's own.
  const ink = (color?: string) => (color === undefined ? {} : { color })
  const ground = (color?: string) => (color === undefined ? {} : { backgroundColor: color })

  on('ui.render', { component: 'AssistantMessage' }, async ($, e, next) => {
    if (e.surface !== 'terminal') {
      return next(e)
    }

    const { Box, Link, Markdown, Text } = $.ui.resolve(e)
    const { text, isFirstOfReply, isSummary } = e.props

    if (isSummary || text.length > LONGEST_DRAWN) {
      return (
        <Box flexDirection="column" {...ground(replyBackground)}>
          {await next(e)}
        </Box>
      )
    }

    const words = (source: string, isBold = false) => (
      <Text {...ink(replyText)} bold={isBold}>
        {spans(source).map(span => {
          const { text, href } = span
          const styles = {
            ...(span.isCode && ink(replyCode)),
            ...(span.isBold && { bold: true }),
            ...(span.isItalic && { italic: true }),
            ...(span.isStruck && { strikethrough: true }),
          }
          const content = href === undefined || href.length > LONGEST_HREF ? text : <Link href={href} label={text} />

          return Object.keys(styles).length > 0 ? <Text {...styles}>{content}</Text> : content
        })}
      </Text>
    )

    return (
      <Box marginTop={1} {...ground(replyBackground)}>
        <Box flexShrink={0} width={2}>
          <Text {...ink(replyText)}>{isFirstOfReply ? '•' : ' '}</Text>
        </Box>
        <Box flexDirection="column" flexGrow={1} flexShrink={1} rowGap={1}>
          {blocks(printable(text)).map(block => {
            switch (block.kind) {
              case 'raw':
                return <Markdown text={block.text} />
              case 'heading':
                return words(block.text, true)
              case 'paragraph':
                return words(block.text)
              case 'list':
                return (
                  <Box flexDirection="column">
                    {block.items.map(item => (
                      <Box paddingLeft={Math.min(item.indent, 12)}>
                        <Box flexShrink={0} width={item.marker.length + 1}>
                          <Text {...ink(replyText)}>{item.marker}</Text>
                        </Box>
                        <Box flexDirection="column" flexGrow={1} flexShrink={1} rowGap={1}>
                          {item.text.split('\n\n').map(paragraph => words(paragraph))}
                        </Box>
                      </Box>
                    ))}
                  </Box>
                )
            }
          })}
        </Box>
      </Box>
    )
  })

  on('ui.render', { component: 'UserMessage' }, ($, e, next) => {
    const isTyped = e.props.origin.kind === 'composer'

    if (e.surface !== 'terminal' || !isTyped || e.props.text.length > LONGEST_DRAWN) {
      return next(e)
    }

    const { Box, Text } = $.ui.resolve(e)

    return (
      <Box marginTop={1} {...ground(personBackground)}>
        <Box flexShrink={0} width={2}>
          <Text {...ink(personText)} bold={isPersonBold}>
            {'>'}
          </Text>
        </Box>
        <Box flexGrow={1} flexShrink={1}>
          <Text {...ink(personText)} bold={isPersonBold}>
            {printable(e.props.text)}
          </Text>
        </Box>
      </Box>
    )
  })
}
