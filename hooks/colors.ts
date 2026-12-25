import type { PluginOptions } from 'claude-code'

const NAMES: Record<string, string> = {
  kırmızı: '#ff4d5e',
  turuncu: '#ff9f43',
  sarı: '#ffe066',
  yeşil: '#5ee6a0',
  turkuaz: '#5eead4',
  mavi: '#6cb6ff',
  mor: '#a78bfa',
  lila: '#d8c7ff',
  pembe: '#ff8ad8',
  beyaz: '#ffffff',
  gri: '#a0a0a0',
  siyah: '#000000',
}

// A color as the person wrote it: a hex value, one of the names above, or
// `yok` for none. Undefined means none; anything unknown is the default.
export function color(written: unknown, byDefault: string): string | undefined {
  for (const value of [written, byDefault]) {
    const word = String(value ?? '').trim().toLocaleLowerCase('tr')

    if (word === 'yok') {
      return undefined
    }

    if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/.test(word)) {
      return word
    }

    if (Object.hasOwn(NAMES, word)) {
      return NAMES[word]
    }
  }

  return undefined
}

export function look(options: PluginOptions) {
  return {
    personText: color(options.mesaj_yazi, 'kırmızı'),
    personBackground: color(options.mesaj_arka_plan, 'yok'),
    isPersonBold: options.mesaj_kalin !== false,
    replyText: color(options.yanit_yazi, 'lila'),
    replyBackground: color(options.yanit_arka_plan, '#1c1628'),
    replyCode: color(options.yanit_kod, 'turkuaz'),
  }
}
