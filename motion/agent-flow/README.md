# موشن گرافیک «مسیر کامل Agent»

ویدیوی عمودی ۱۰۸۰×۱۹۲۰ (۳۰ فریم)، ساخته‌شده با کد (HTML Canvas + Playwright + ffmpeg).

- `out/agent-flow-voice.mp4` — نسخهٔ اصلی: سبک «نوین هوش»، کاراکتر کارتونی، صدا و موسیقی ملایم (در Git ذخیره نمی‌شود)
- `out/agent-flow.mp4` — نسخهٔ قبلی بدون صدا (سبک مارپیچ کارت‌ها)
- `music.py` — ساخت موسیقی ملایم اختصاصی (`out/music.wav`)
- `narration-dari.md` — نرشن فارسی دری با زمان‌بندی
- `out/narration.srt` — زیرنویس
- `script.json` — مدت هر صحنه و متن نرشن؛ `dur` طول صحنه و `cues` لحظه‌ی انیمیشن‌ها (هماهنگ با صدا) است
- `scene.js` — طراحی و انیمیشن

برای ساخت دوباره این‌ها لازم است (هر دو عمداً در Git نیستند، چون مخزن عمومی است):
`assets/voice.mp3` (صدا) و پوشهٔ `assets/me/` (تصاویر کاراکتر).

```bash
python3 music.py
```

```bash
node render.js
```

شمارهٔ بخش در `script.json` با کلید `part` تغییر می‌کند.

(نیاز به Node، Playwright، ffmpeg و Python با numpy.) فونت‌ها: Vazirmatn، Poppins و JetBrains Mono (مجوز SIL OFL).
