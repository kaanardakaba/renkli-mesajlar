# renkli-mesajlar

Claude Code terminalinde senin mesajlarını ve Claude'un yanıtlarını ayrı renklerde gösteren bir mod.

- **Senin mesajların:** parlak kırmızı ve kalın yazı, terminalin kendi arka planı
- **Claude'un yanıtları:** açık lila yazı, çok koyu mor arka plan, turkuaz satır içi kod

Yalnızca görüntüyü değiştirir, mesajların içeriğine dokunmaz. Kod blokları, tablolar ve alıntılar Claude Code'un kendi renkleriyle çizilir. Masaüstü uygulamasında ve editörlerde bir şey değiştirmez.

## Kurulum

Terminaldeki bir Claude Code oturumunda:

```
/plugin install renkli-mesajlar --marketplace kaanardakaba/renkli-mesajlar
```

Marketplace eklensin mi diye sorunca `y` de, sonra kapsamı seç.

Kabuktan:

```
claude plugin install renkli-mesajlar --marketplace kaanardakaba/renkli-mesajlar
```

Depo özel olduğu sürece yalnızca depoya erişimi olan ve bilgisayarında github.com için git kimliği ayarlı kişiler kurabilir.

## Renkleri değiştirmek

Renkler `hooks/register.tsx` dosyasının başında: `PERSON_TEXT`, `REPLY_BACKGROUND`, `REPLY_TEXT` ve `REPLY_CODE`.
