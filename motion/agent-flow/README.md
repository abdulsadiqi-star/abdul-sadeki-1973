# موشن گرافیک «مسیر کامل Agent»

ویدیوی عمودی ۱۰۸۰×۱۹۲۰ (۳۰ فریم)، ساخته‌شده با کد (HTML Canvas + Playwright + ffmpeg).

- `out/agent-flow.mp4` — ویدیو بدون صدا
- `out/agent-flow-voice.mp4` — ویدیو با صدا (در Git ذخیره نمی‌شود؛ برای ساخت آن `assets/voice.mp3` را بگذارید)
- `narration-dari.md` — نرشن فارسی دری با زمان‌بندی
- `out/narration.srt` — زیرنویس
- `script.json` — مدت هر صحنه و متن نرشن؛ `dur` طول صحنه و `cues` لحظه‌ی انیمیشن‌ها (هماهنگ با صدا) است
- `scene.js` — طراحی و انیمیشن

```bash
node render.js
```

(نیاز به Node، Playwright و ffmpeg.) فونت‌ها: Vazirmatn، Poppins و JetBrains Mono (مجوز SIL OFL).
