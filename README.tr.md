# renkli-mesajlar

[English](README.md)

Claude Code terminalinde senin mesajlarını ve Claude'un yanıtlarını ayrı renklerde gösteren bir mod.

![Claude Code sohbeti: senin mesajların kırmızı, Claude’un yanıtları koyu mor üstünde lila](assets/screenshot.png)

Renkleri kendin seçersin. Varsayılanlar:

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

## Renkleri değiştirmek

Mod varsayılan renklerle kurulur. Renkleri seçmek için Claude Code'da şunu yaz:

```
/plugin configure renkli-mesajlar@renkli-mesajlar
```

| Ayar | Varsayılan |
| --- | --- |
| Your messages: text color | `red` |
| Your messages: background | `none` |
| Your messages: bold | açık |
| Claude's replies: text color | `lilac` |
| Claude's replies: background | `#1c1628` |
| Claude's replies: inline code color | `turquoise` |

Her renk için şunlardan birini yaz:

- Hex kodu: `#ff4d5e`
- Ad: kırmızı, turuncu, sarı, yeşil, turkuaz, mavi, mor, lila, pembe, beyaz, gri, siyah (İngilizceleri de olur: red, blue, lilac…)
- `yok` (ya da `none`): terminalin kendi rengi

Tanınmayan bir değer yazarsan varsayılan renk kullanılır.

## Geliştirme

Depo klasöründe:

```
claude plugin validate .
claude plugin test .
```

`main` dalına her gönderimde ve her pull request'te aynı ikisi GitHub Actions'ta çalışır.

## Lisans

[MIT](LICENSE)
