# شوارع بلال على أندرويد

نسخة v107 فيها لعبة الويب كاملة في `assets/www/`. تطبيق أندرويد بيقدّمها إلى WebView محليًا على `https://game.local/index.html`. ملفات `classes.dex` وأيقونات التطبيق من APK v106 اللي قدّمه صاحب المشروع. ملفات Java الأصلية ما كانتش ضمن المواد المتاحة. تقدر تعدّل اللعبة في [game/](../game/) وتعيد تجميعها مع نفس مشغّل أندرويد.

| الخاصية | القيمة |
| --- | --- |
| معرّف التطبيق | `com.belal.game.mobile` |
| Activity | `com.belal.game.MainActivity` |
| إصدار التطبيق | 107 |
| الحد الأدنى المعلن | API 21 |
| الإصدار المستهدف | API 34 |
| العرض | أفقي، WebView حديث مع WebGL 1 مطلوب |

نسخة التحميل موقّعة بمفتاح اختبار. كل تثبيت بحزمة مختلفة ليه مساحة حفظ مستقلة. لو نشرت نسخة بمفتاحك، احتفظ بيه في مكان آمن عشان تقدر تحدّثها بعدين. لو الحزمة اتثبتت قبل كده بتوقيع مختلف، استخدم معرّف حزمة مستقل في الملف `AndroidManifest.xml` للنسخة اللي بتبنيها عشان تحافظ على الحفظ القديم.

## إعادة البناء

استخدم Linux مع Python 3 وJDK 17 وAndroid SDK. ضيف مجلد Build Tools اللي فيه `aapt` و`zipalign` و`apksigner` إلى PATH. شغّل الأوامر من جذر المستودع.

لو محتاج مفتاح محلي جديد، شغّل الأمر ده مرة واحدة. استخدم مكان خارج المستودع.

```bash
keytool -genkeypair -alias belal -keyalg RSA -keysize 3072 -validity 10000 \
  -storetype PKCS12 -keystore "$HOME/belal-mobile.p12"
```

اختار مسار Android SDK المناسب عندك. كلمة السر بتتقرأ من سطر الأوامر من غير ما تظهر في سجل الأوامر.

```bash
export ANDROID_JAR="$ANDROID_HOME/platforms/android-34/android.jar"
export KEYSTORE="$HOME/belal-mobile.p12"
read -rsp 'Keystore password ' KS_PASS
export KS_PASS
python3 tools/offline.py
tools/build-apk.sh
unset KS_PASS
python3 tests/package.py
```

البناء بيحدّث `releases/BelalGame-v107.apk` وملف `SHA256SUMS` بعد مراجعة التوقيع والمحاذاة. غيّر رقم الإصدار واسم ملف الإخراج عند تجهيز إصدار جديد. الامتداد `.idsig` وملفات التوقيع الخاصة خارج ملفات المشروع المنشورة.

لإعادة تجهيز نسختي الويب والموديلات للتحميل بعد تعديل الملفات، شغّل `python3 tools/pack-downloads.py`. هتلاقي الملفين والبصمات في `releases/downloads/`.

## الاختبارات

اختبارات Node.js بتراجع التصادم، ورسم أجزاء المدينة حسب الكاميرا، وبوابات التحدي، والملفات الخمسة بصيغة GLB. اختبار الحزمة بيقارن كل ملف في اللعبة وملف المشغّل بالنسخ الموجودة في التطبيق.

```bash
node tests/core.test.cjs
python3 tests/package.py
(cd releases && sha256sum --check SHA256SUMS)
apksigner verify --verbose releases/BelalGame-v107.apk
zipalign -c 4 releases/BelalGame-v107.apk
```

لاختبارات المتصفح استخدم Python مع Playwright وChromium. شغّل `python3 -m http.server 3000` من الجذر في نافذة تانية. الاختبارات بتحفظ لقطاتها في `screenshots/` أو المسار اللي بتحدّده بمتغير `SHOTS`.

```bash
python3 -m pip install playwright
python3 -m playwright install chromium
python3 tests/mobile.py
python3 tests/offline.py
python3 tests/sprint.py
python3 tests/apk_web.py
```

| الاختبار | التغطية |
| --- | --- |
| `mobile.py` | تشغيل الوضعين، استقلال الرصيد، قبول ورفض وتحصيل المشوار، تغيير اللون، حالة لمس البنزين والتوجيه بإصبعين، تحميل أصوات القصة. بيحط العربية عند نقطتي المشوار عشان يختبر التفاعل والدفع مباشرة. |
| `offline.py` | فتح اللعبة بعد قطع الاتصال، قراءة مقطع صوتي جزئي، استكمال أول هدف بعد إعادة التشغيل والمشي ناحيته. |
| `sprint.py` | سواقة المسافة كاملة بدواسة اللمس، إيقاف مؤقت، عقوبات البوابات، أفضل وقت، صرف المكافأة مرة واحدة، أوضاع الفتيس. |
| `apk_web.py` | تحميل ملفات الويب من داخل الـAPK في Chromium، التنقل بالخريطة، الرجوع من القوائم، وحفظ اللغة. |

دي اختبارات تشغيل في متصفح بمحاكاة اللمس. تجربة تثبيت التطبيق وأداء الرسومات والحرارة على جهاز أندرويد فعلي لسه مطلوبة. على جهاز اختبار متصل تقدر تستخدم الأوامر دي.

```bash
adb install -r releases/BelalGame-v107.apk
adb shell am start -n com.belal.game.mobile/com.belal.game.MainActivity
```
