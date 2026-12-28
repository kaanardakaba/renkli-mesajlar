import type { PluginOptions } from 'claude-code'

const NAMES: Record<string, string> = {
  red: '#ff4d5e',
  orange: '#ff9f43',
  yellow: '#ffe066',
  green: '#5ee6a0',
  turquoise: '#5eead4',
  blue: '#6cb6ff',
  purple: '#a78bfa',
  lilac: '#d8c7ff',
  pink: '#ff8ad8',
  white: '#ffffff',
  gray: '#a0a0a0',
  black: '#000000',
}

// Other names for the same colors: the Turkish ones, and a second spelling.
const ALIASES: Record<string, string> = {
  kırmızı: 'red',
  turuncu: 'orange',
  sarı: 'yellow',
  yeşil: 'green',
  turkuaz: 'turquoise',
  mavi: 'blue',
  mor: 'purple',
  lila: 'lilac',
  pembe: 'pink',
  beyaz: 'white',
  gri: 'gray',
  grey: 'gray',
  siyah: 'black',
  yok: 'none',
}

// A color as the person wrote it: a hex value, one of the names above, or
// `none`. Undefined means none; anything unknown is the default.
export function color(written: unknown, byDefault: string): string | undefined {
  for (const value of [written, byDefault]) {
    const trimmed = String(value ?? '').trim()

    // Turkish and English lower an `I` differently: SARI is sarı, PINK is pink.
    for (const lowered of [trimmed.toLowerCase(), trimmed.toLocaleLowerCase('tr')]) {
      const word = Object.hasOwn(ALIASES, lowered) ? ALIASES[lowered] : lowered

      if (word === undefined) {
        continue
      }

      if (word === 'none') {
        return undefined
      }

      if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/.test(word)) {
        return word
      }

      if (Object.hasOwn(NAMES, word)) {
        return NAMES[word]
      }
    }
  }

  return undefined
}

export function look(options: PluginOptions) {
  return {
    personText: color(options.mesaj_yazi, 'red'),
    personBackground: color(options.mesaj_arka_plan, 'none'),
    isPersonBold: options.mesaj_kalin !== false,
    replyText: color(options.yanit_yazi, 'lilac'),
    replyBackground: color(options.yanit_arka_plan, '#1c1628'),
    replyCode: color(options.yanit_kod, 'turquoise'),
  }
}
