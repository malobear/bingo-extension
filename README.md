<p align="center"><img src="brand/logo.png" alt="Lucky Dauber — your bingo sidekick" width="480"></p>

# Lucky Dauber: FFXIV venue bingo helper

**Lucky Dauber is a free, open-source bingo helper for Final Fantasy XIV (FFXIV) venue nights on [bingo.gamba.pro](https://bingo.gamba.pro).** It highlights called numbers, can auto-daub your cards, and shows how close every card is to bingo, so you never miss a number while you're chatting, dancing or tending the bar. Works in Chrome, Edge, Brave and other Chromium browsers.

**[Download the latest release](https://github.com/malobear/lucky-dauber/releases/latest)** · [Install guide](#install)

![Lucky Dauber highlighting called numbers and showing how close each card is](docs/screenshots/near.png)

## What it does

- **Highlights every called number** on all your cards in yellow. The newest call glows red.
- **Shows how close each card is.** Each card's FREE square becomes a counter of how many numbers it still needs:
  - grey = 3 or more to go
  - orange = 2 away
  - pulsing red = **1 away**
  - green = **BINGO**
- **Points at the winning number.** If one number would finish a line, that square gets a pulsing cyan box, and the panel says *"Wins now with: 70 (card 1)"*.
- **Auto-daub** (optional): stamps called numbers for you. It retries if the game misses a click and never un-stamps a square.
- **Knows the stages**: One Line, Two Lines and Full Board. It glows green and beeps when you have a winner:

![A winning card glowing green, with BINGO in its FREE square and "claim it!" in the panel](docs/screenshots/win.png)

- **Chaos Mode friendly.** It keeps up however the board reshuffles, and tracks your best **column**. Numbers only move up and down within their own column, so column progress is the progress that sticks.

## Install

Lucky Dauber isn't on the Chrome Web Store, so you add it to Chrome yourself. It takes about a minute and works in Chrome, Edge, Brave and other Chromium browsers.

1. **Download it.** Go to the [latest release](https://github.com/malobear/lucky-dauber/releases/latest) and download **`lucky-dauber-v….zip`** under *Assets*.
2. **Unzip it** somewhere you'll keep it, like `Documents\Lucky Dauber`. Chrome runs the extension from this folder, so don't delete it afterwards.
3. **Open the extensions page.** Type `chrome://extensions` in the address bar and press Enter. In Edge it's `edge://extensions`.
4. **Turn on Developer mode** with the switch in the top-right corner. In Edge it's in the left sidebar.
5. **Click "Load unpacked"** and select the unzipped **`lucky-dauber`** folder: the one that has `manifest.json` directly inside it.
6. **Pin it (optional).** Click the puzzle-piece icon in the toolbar and pin **Lucky Dauber** so you can see it's installed.
7. **Open your bingo game** (refresh the page if it was already open). The Lucky Dauber panel appears in the bottom-left corner.

> Chrome may show a "developer mode extensions" notice when it starts. That's normal for extensions installed this way. Just close it.

### Updating

1. Download the new ZIP from the [latest release](https://github.com/malobear/lucky-dauber/releases/latest) and replace the files in your Lucky Dauber folder with the new ones.
2. Go to `chrome://extensions` and click the **↻ reload** icon on Lucky Dauber.
3. Refresh the game page.

### Uninstalling

Click **Remove** on Lucky Dauber in `chrome://extensions`, then delete the folder.

## Using it

- **Auto-daub:** tick **Auto-daub called numbers** in the panel to have it stamp for you. Have it on in **one tab only**, so two tabs don't both click the same square.
- **Daubing yourself?** Leave it unticked. The highlights, counters and winning-number hints still work.
- **Winning:** when the panel shows the green **BINGO!**, press the game's own BINGO button. Lucky Dauber never claims for you.

## Troubleshooting

- **No panel in the bottom-left?** Make sure the extension is switched on in `chrome://extensions`, then refresh the game page.
- **Panel shows but nothing highlights?** Wait for the first number to be called. If it still doesn't work, the site may have changed its layout. Tell whoever sent you this.
- **Changes not showing after an update?** You need to both reload the extension and refresh the game page.

## Good to know

- Lucky Dauber is a fan-made helper. It isn't made by, or affiliated with, the bingo site, any FFXIV venue, or Square Enix. FINAL FANTASY is a registered trademark of Square Enix Holdings Co., Ltd.
- It only runs on bingo.gamba.pro, collects nothing and sends nothing anywhere.
- Check that your game's host is fine with helpers, especially auto-daub, before using it.
- The screenshots above come from a demo page (`docs/demo.html`) with the extension running on it, not from a real game.

## License

[MIT](LICENSE): free to use, share and modify.
