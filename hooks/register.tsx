import type { Register } from 'claude-code'

import { blocks, spans } from './markdown'

// Vivid red for the person's own messages, with no background, so the
// terminal's shows through.
const PERSON_TEXT = '#ff4d5e'

// Lilac words on near-black purple for Claude's replies.
const REPLY_BACKGROUND = '#1c1628'
const REPLY_TEXT = '#d8c7ff'
const REPLY_CODE = '#5eead4'
const LONGEST_DRAWN = 20_000

export const register: Register = on => {
  on('ui.render', { component: 'AssistantMessage' }, async ($, e, next) => {
    if (e.surface !== 'terminal') {
      return next(e)
    }

    const { Box, Link, Markdown, Text } = $.ui.resolve(e)
    const { text, isFirstOfReply, isSummary } = e.props

    if (isSummary || text.length > LONGEST_DRAWN) {
      return (
        <Box flexDirection="column" backgroundColor={REPLY_BACKGROUND}>
          {await next(e)}
        </Box>
      )
    }

    const words = (source: string, isBold = false) => (
      <Text color={REPLY_TEXT} bold={isBold}>
        {spans(source).map(span => {
          switch (span.kind) {
            case 'code':
              return <Text color={REPLY_CODE}>{span.text}</Text>
            case 'bold':
              return <Text bold>{span.text}</Text>
            case 'italic':
              return <Text italic>{span.text}</Text>
            case 'link':
              return <Link href={span.href} label={span.text} />
            default:
              return span.text
          }
        })}
      </Text>
    )

    return (
      <Box marginTop={1} backgroundColor={REPLY_BACKGROUND}>
        <Box flexShrink={0} width={2}>
          <Text color={REPLY_TEXT}>{isFirstOfReply ? '⏺' : ' '}</Text>
        </Box>
        <Box flexDirection="column" flexGrow={1} flexShrink={1} rowGap={1}>
          {blocks(text).map(block => {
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
                          <Text color={REPLY_TEXT}>{item.marker}</Text>
                        </Box>
                        <Box flexGrow={1} flexShrink={1}>
                          {words(item.text)}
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
      <Box marginTop={1}>
        <Box flexShrink={0} width={2}>
          <Text color={PERSON_TEXT} bold>
            ❯
          </Text>
        </Box>
        <Box flexGrow={1} flexShrink={1}>
          <Text color={PERSON_TEXT} bold>
            {e.props.text}
          </Text>
        </Box>
      </Box>
    )
  })
}
