# renkli-mesajlar

[Türkçe](README.tr.md)

A mod that shows your messages and Claude's replies in separate colors in the Claude Code terminal. The name is Turkish for "colorful messages".

![A Claude Code chat with the person's messages in red and Claude's replies in lilac on dark purple](assets/screenshot.png)

You choose the colors. The defaults:

- **Your messages:** bright red, bold text on the terminal's own background
- **Claude's replies:** light lilac text on a very dark purple background, with turquoise inline code

It changes only how messages look, never what they say. Code blocks, tables and quotes are drawn in Claude Code's own colors. It changes nothing in the desktop app or in editors.

## Install

In a Claude Code session in the terminal:

```
/plugin install renkli-mesajlar --marketplace kaanardakaba/renkli-mesajlar
```

Answer `y` when it asks whether to add the marketplace, then pick a scope.

From a shell:

```
claude plugin install renkli-mesajlar --marketplace kaanardakaba/renkli-mesajlar
```

## Change the colors

The mod installs with the default colors. To choose your own, type this in Claude Code:

```
/plugin configure renkli-mesajlar@renkli-mesajlar
```

| Setting | Default |
| --- | --- |
| Your messages: text color | `red` |
| Your messages: background | `none` |
| Your messages: bold | on |
| Claude's replies: text color | `lilac` |
| Claude's replies: background | `#1c1628` |
| Claude's replies: inline code color | `turquoise` |

For each color, write one of these:

- A hex code: `#ff4d5e`
- A name: red, orange, yellow, green, turquoise, blue, purple, lilac, pink, white, gray, black (the Turkish names work too)
- `none`: the terminal's own color

If the mod does not recognize a value, it uses the default color.

## Development

In the repository folder:

```
claude plugin validate .
claude plugin test .
```

GitHub Actions runs the same two on every push to `main` and on every pull request.

## License

[MIT](LICENSE)
