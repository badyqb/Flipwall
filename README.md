# Flipwall

A split-flap board for the TV you already have, controlled from your phone.

**[Try the demo](https://badyqb.github.io/Flipwall/)**. Nothing you do there is saved.

![The Classic board](docs/classic.png)

| | |
|---|---|
| ![Airport](docs/airport.png) Airport | ![Pitch](docs/pitch.png) Pitch |
| ![Dots](docs/dots.png) Dots, in Amber | ![Bricks](docs/bricks.png) Bricks |

- Five styles, with colour, depth, spacing, padding and letter size
- Change anything on your phone and the TV follows straight away
- Message themes you can edit, plus your own messages
- The sound of a real split-flap board
- Gallery mode: dimmed, silent, a new page every 10 minutes
- 4K pictures of your board for a TV's art mode

No app store, framework or build step.

## Why I made this

I love the split-flap boards you see in airports, and I wanted one on my living room wall. I have a Hisense Canvas TV, which hangs like a picture frame, so it felt like the right place for it.

I looked at what was already out there and learned a lot from it (see [Credits](#credits-and-licence)). But I wanted a board for my family: our own messages, changed from a phone, in a look that suits the room, with the sound of a real board and a dim mode for when the TV should feel like art.

### Why it's a website and not an app

My first idea was an Android app. Then I found out my TV runs VIDAA, not Android, so it couldn't install one. It does have a web browser.

That turned out to be the better way:

- It isn't tied to one brand. It should open on any TV with a modern browser.
- There is nothing to install on the TV or the phone.
- An open board updates itself when I change something.

The trade-off is that a website can't start with the TV or turn down its backlight.

## What you need

| You need | Why | Cost |
|---|---|---|
| A TV with a web browser | Shows the board | You have it |
| A phone | Controls the board | You have it |
| A [Cloudflare account](https://dash.cloudflare.com/sign-up) | Puts your board online and saves your settings | The free plan should be enough for a home |
| A computer with [Node.js](https://nodejs.org), version 22.19 or newer | Used once, to set it up | Free |

You don't need to know how to code, and there are no API keys. The phone and TV can be on different networks.

## Set it up

### Option 1: ask your AI agent

If you use an agent that can run commands on your computer, such as Claude Code, Codex or Gemini CLI, paste this:

```text
Set up my own copy of https://github.com/badyqb/Flipwall

1. Download it and read README.md.
2. Check that I have Node.js 22.19 or newer. If not, help me install it.
3. Run it on my computer with "npx wrangler dev". Check that the phone page
   opens, and that the board opens at the same address with /tv.
4. In wrangler.jsonc, change "name" to something hard to guess. The board has
   no password, so anyone with the address can change it.
5. Ask me before you put it online. Then run "npx wrangler deploy". I will sign
   in to Cloudflare myself in the browser. Never ask me for my password.
6. Give me the phone address and the TV address (the one ending in /tv), and
   tell me how to open it on my TV. Ask me which TV I have.

Keep LICENSE, CREDITS.md and the licenses folder.
```

### Option 2: do it yourself

1. Press **Code**, then **Download ZIP**, unzip it, and open a terminal in the folder.
2. Try it on your computer:

   ```sh
   npx wrangler dev
   ```

   Open the address it prints for the phone page. Add `/tv` for the board.
3. In `wrangler.jsonc`, change `"name"` to something hard to guess.
4. Put it online. The first time, it opens your browser so you can sign in to Cloudflare:

   ```sh
   npx wrangler deploy
   ```

5. Open the address it prints on your phone, and the same address with `/tv` on your TV.

**There is no password. Anyone who has your address can read and change your board.** Share it only with your household, and don't put anything private on it.

## Put it on your TV

I made it for a Hisense Canvas TV (VIDAA) and haven't tried other TVs.

On VIDAA, open the `/tv` address in **Browser**, go up to the bar at the top, choose the add icon, then **Add**. The board appears under Shortcuts on the home screen. Menu names differ between versions.

If there is no sound, press OK on the remote, then choose **Show the board**. Many browsers stay silent until you press something.

| Button | Does |
|---|---|
| OK | Opens settings |
| Arrows | Move around settings |
| Back | Opens or closes settings |

## Messages

<img src="docs/phone.png" width="260" alt="The phone remote">

Press **Edit** beside a theme to rewrite, add or delete its messages. Long messages wrap by themselves, and return starts a new line. **Show on the TV now** puts one message up without saving it.

The built-in themes are health, exam study (PSLE, Singapore's primary school exam), Ramadan and family. To swap them for your own, edit `LIBRARY` in `public/index.html`. If you rename a theme, change `THEMES` in `worker.js` too.

## Using less power

**Gallery mode** dims the picture to about 27% (Day), 10% (Evening) or 3% (Night) of its normal light, worked out for a typical screen. A web page can't turn down the TV's backlight, so lower that in the TV's picture settings.

To use your TV's own art mode, open **Pictures for Art Mode** on the phone page, make the pictures and add them to the TV like any photo.

## How it is built

| File | Job |
|---|---|
| `worker.js` | Saves settings and sends them to the TV live |
| `public/index.html` | Phone page and message themes |
| `public/tv.html` | TV page and its settings screen |
| `public/board.js` | Draws the board, all five styles |
| `public/shared.js`, `public/shared.css` | Used by both pages |
| `wrangler.jsonc` | Cloudflare setup |
| `index.html` | The online demo: both pages side by side, with nothing saved. You don't need it for your own board |

An open TV page reloads itself after you deploy a new version.

## Credits and licence

Based on [Split-Flap Board](https://github.com/MMacLaine/split-flap) by Matthew MacLaine, with a recording from [FlipOff](https://github.com/magnum6actual/flipoff) by magnum6actual. See [CREDITS.md](CREDITS.md) for everything used.

MIT. The fonts are under the SIL Open Font License. Use it, change it, and keep the credits.
