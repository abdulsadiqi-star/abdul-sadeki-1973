# Novin Hosh Reel · ویدیوی موشن گرافیک نوین هوش

A 15-second, 60 fps brand reel in two formats — `novin-hosh.mp4` (16:9, 1920×1080) and
`novin-hosh-vertical.mp4` (9:16, 1080×1920, for Reels, Shorts and Telegram) — for **Novin Hosh (نوین هوش)**, built on
the same code-only engine as `../reel.html`: one canvas for the picture, numpy
synthesis for the sound. The text is Dari with a few English words.

Brand: dark green `#0c2016`, lime `#c4f24b`, paper `#f4f7f2`, the N logo tile,
Vazirmatn and Lalezar (both SIL Open Font License, in `fonts/`).

| Time | Section | What happens |
|---|---|---|
| 0–2s | 01 Genesis · آغاز | A lime spark wires up a ring of neurons, squashes and snaps into a line |
| 2–4.5s | 02 Form · شکل | Circle → square → triangle → sparkle → the logo tile; the N draws itself and the camera dives through it |
| 4.5–7.5s | 03 Kinetic Type · تایپوگرافی | NOVIN HOSH drops in, then یاد بگیر (loading bar) · بساز (blocks) · بپرس (chat bubble + AI reply) · پیشرفت کن (rising chart) |
| 7.5–10.9s | 04 Neural Net · شبکهٔ عصبی | 1,500 wired particles: sphere → "AI" + هوش مصنوعی → explosion through a warp tunnel |
| 10.5–12.45s | 05 Data Field · داده | Brand-green band wipe into a rippling 576-cell grid |
| 12.45–15s | 06 Novin Hosh | The dots fly into the logo lockup, the site's headline «هوش مصنوعی را درست یاد بگیرید، درست به‌کار ببرید.» and the «نوین هوش را دنبال کنید» button, then everything collapses into one spark |

## 30-second cut
`novin-hosh-30s.mp4` and `novin-hosh-vertical-30s.mp4` are the calmer versions. They are not a plain
slow-down: scene time runs through a smooth curve (`KNOTS` in `reel.html`, mirrored in `soundtrack.py`)
that eases motion and dwells on each readable moment, with a half-time soundtrack of its own.

## Rebuild
```bash
python3 soundtrack.py
NODE_PATH=$(npm root -g) node render.js --workers 4 --out /tmp/novin-build                     # 16:9
NODE_PATH=$(npm root -g) node render.js --workers 4 --out /tmp/novin-build --format vertical   # 9:16
```
For 30 seconds, run `python3 soundtrack.py --long` and add `--seconds 30` to the render commands.
Open `reel.html` (or `reel.html?format=vertical`) in a browser and click to play it live with sound.
In the vertical format NOVIN HOSH breaks onto two lines, the logo lockup stacks, and the grid turns portrait.
