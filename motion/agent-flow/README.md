# موشن گرافیک «مسیر کامل Agent»

ویدیوی عمودی ۱۰۸۰×۱۹۲۰ (۳۰ فریم)، ساخته‌شده با کد (HTML Canvas + Playwright + ffmpeg).

- `out/agent-flow.mp4` — ویدیوی نهایی (بدون صدا)
- `narration-dari.md` — نرشن فارسی دری با زمان‌بندی
- `out/narration.srt` — زیرنویس
- `script.json` — مدت هر صحنه و متن نرشن؛ برای هماهنگی با صدا، `dur`ها را تغییر دهید
- `scene.js` — طراحی و انیمیشن

```bash
node render.js
```

(نیاز به Node، Playwright و ffmpeg.) فونت‌ها: Vazirmatn، Poppins و JetBrains Mono (مجوز SIL OFL).
