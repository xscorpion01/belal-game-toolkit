# شوارع بلال · v107

[تحميل تطبيق أندرويد](https://github.com/xscorpion01/belal-game-toolkit/raw/refs/heads/main/releases/BelalGame-v107.apk) · [المشروع](https://github.com/xscorpion01/belal-game-toolkit)

[نسخة الويب ZIP](https://github.com/xscorpion01/belal-game-toolkit/raw/refs/heads/main/releases/downloads/BelalGame-v107-web.zip) · [موديلات GLB مع كود التوليد](https://github.com/xscorpion01/belal-game-toolkit/raw/refs/heads/main/releases/downloads/Corniche-Models-v107.zip)

## أندرويد

نزّل `BelalGame-v107.apk` وافتحه على جهازك. اسم التطبيق **شوارع بلال 107** ومعرّفه `com.belal.game.mobile`. النسخة موقّعة بمفتاح اختبار مستقل وتقدر تثبّتها جنب v106. التقدم القديم هيفضل في التطبيق القديم. اللعبة بالعرض وبتحتاج WebView حديث يدعم WebGL.

## الويب

لو نزّلت `BelalGame-v107-web.zip` فك الضغط، وافتح الطرفية في المجلد اللي فيه `game` وشغّل الأمر ده.

```sh
python3 -m http.server 3000
```

افتح [اللعبة](http://localhost:3000/game/) على نفس الجهاز. أول تشغيل على localhost أو HTTPS بيحفظ الملفات في المتصفح. بعد تعديل الملفات شغّل `python3 tools/offline.py` لتحديث قائمة الأوفلاين.

## إيه الجديد

- جولة حرة بالكوبيه، ستة ألوان، ودركسيون أو أسهم للتحكم.
- تحدّي على الكورنيش فيه ٨ بوابات وأفضل وقت محفوظ، ومشاوير بركاب وأجرة.
- حفظ منفصل للقصة والجولة الحرة. تكملة الهدف بعد إعادة الفتح.
- ثلاثة مستويات للرسومات، خريطة محلية بتلف مع العربية، واتجاه ومسافة للهدف.

من **جولة حرة ← القائمة** اختار **تحدّي الكورنيش** أو **طلب مشوار**.

## الملفات والحقوق

المحرك الأصلي ومحتوى القصة والصوت وملفات مشغّل أندرويد من لعبة v106 المقدّمة للمشروع. حقوق المواد الأصلية محفوظة لأصحابها. ملفات المجسّمات الخمسة في `Corniche-Models-v107.zip` وكود توليدها برخصة MIT. خط Noto Kufi Arabic مرفق مع رخصته في `game/OFL.txt`.

اتراجعت سلامة حزمة أندرويد وتوقيعها. اختبارات التشغيل اتعملت في Chromium بمحاكاة اللمس. تجربة التثبيت على موبايل أندرويد فعلي لسه مطلوبة.
