# شوارع بلال على أندرويد

نسخة v108 فيها لعبة الويب كاملة في `assets/www/`. تطبيق أندرويد بيقدّمها إلى WebView محليًا على `https://game.local/index.html`. ملفات `classes.dex` وأيقونات التطبيق من APK v106 اللي قدّمه صاحب المشروع. ملفات Java الأصلية ما كانتش ضمن المواد المتاحة. تقدر تعدّل اللعبة في [game/](../game/) وتعيد تجميعها مع نفس مشغّل أندرويد.

| الخاصية | القيمة |
| --- | --- |
| معرّف التطبيق | `com.belal.game.mobile` |
| Activity | `com.belal.game.MainActivity` |
| إصدار التطبيق | 108 |
| الحد الأدنى المعلن | API 21 |
| الإصدار المستهدف | API 34 |
| العرض | أفقي، WebView حديث مع WebGL 1 مطلوب |

نسخة التحميل موقّعة بنفس مفتاح الاختبار المستخدم في v107. تقدر تثبّتها فوق v107 المنشورة هنا من غير ما تحذف التطبيق. حذف التطبيق ممكن يمسح الحفظ. كل تثبيت بحزمة مختلفة ليه مساحة حفظ مستقلة. لو نشرت نسخة بمفتاحك، احتفظ بيه في مكان آمن عشان تقدر تحدّثها بعدين. لو الحزمة اتثبتت قبل كده بتوقيع مختلف، استخدم معرّف حزمة مستقل في الملف `AndroidManifest.xml` للنسخة اللي بتبنيها عشان تحافظ على الحفظ القديم.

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

البناء بيحدّث `releases/BelalGame-v108.apk` وملف `SHA256SUMS` بعد مراجعة التوقيع والمحاذاة. غيّر رقم الإصدار واسم ملف الإخراج عند تجهيز إصدار جديد. الامتداد `.idsig` وملفات التوقيع الخاصة خارج ملفات المشروع المنشورة.

الملف `tools/offline.py` بينسخ [كود القرار](../js/09-branch-choice.js) من المشروع إلى `game/branch-choice.js` وبيحدّث قائمة الملفات. عدّل النسخة الموجودة في `js/` وشغّل الأمر قبل اختبارات المتصفح. في نسخة الويب المنفصلة، السكريبت بيستخدم الملف المرفق.

لتجهيز نسختي الويب والموديلات بعد تعديل اللعبة، شغّل الأوامر دي من جذر المشروع. الاختبار بيفكّ كل ملف لوحده وبيشغّل أدوات البناء منه ويتأكد إن النتيجة مطابقة.

```bash
node tools/export-models.mjs
python3 tools/pack-downloads.py
python3 tests/downloads.py
```

هتلاقي الملفين والبصمات في `releases/downloads/`.

## الاختبارات

اختبارات Node.js بتراجع التصادم، ورسم أجزاء المدينة حسب الكاميرا، وبوابات التحدي، والملفات الثمانية بصيغة GLB. كمان بتراجع حجز المشاوير، وتوقيت الرالي وترتيب المنافسين، ونهايات القصة. اختبار الحزمة بيقارن كل ملف في اللعبة وملف المشغّل بالنسخ الموجودة في التطبيق.

```bash
node --test tests/core.test.cjs tests/routes.test.cjs
python3 tests/package.py
(cd releases && sha256sum --check SHA256SUMS)
apksigner verify --verbose releases/BelalGame-v108.apk
zipalign -c 4 releases/BelalGame-v108.apk
```

لاختبارات المتصفح استخدم Python مع Playwright وChromium. شغّل `python3 -m http.server 3000` من الجذر في نافذة تانية. الاختبارات بتحفظ لقطاتها في `screenshots/` أو المسار اللي بتحدّده بمتغير `SHOTS`.

```bash
python3 -m pip install playwright
python3 -m playwright install chromium
python3 tests/mobile.py
python3 tests/shift.py
python3 tests/story.py
python3 tests/finale.py
python3 tests/rally.py
python3 tests/garage.py
python3 tests/offline.py
python3 tests/sprint.py
python3 tests/apk_web.py
python3 tests/upgrade.py
```

| الاختبار | التغطية |
| --- | --- |
| `mobile.py` | تشغيل الوضعين، استقلال الرصيد، قبول ورفض وتحصيل المشوار، تغيير اللون، حالة لمس البنزين والتوجيه بإصبعين، تحميل أصوات القصة. بيحط العربية عند نقطتي المشوار عشان يختبر التفاعل والدفع مباشرة. |
| `offline.py` | فتح اللعبة بعد قطع الاتصال، قراءة مقطع صوتي جزئي، استكمال أول هدف بعد إعادة التشغيل والمشي ناحيته. |
| `shift.py` | قبول أول مشوارين في القصة، وحفظ الراكب والهدف قبل الركوب وبعده، وصرف الأجرة مرة واحدة. |
| `story.py` | ترتيب المشاهد من بعد مشاوير التاكسي لحد القرار الأخير، والخروج من الشقة للجراج. |
| `finale.py` | اختيار كل طريق، وتأجيل الطلب، وحفظ القرار، والفجر التاني. |
| `garage.py` | تدوير كل الموديلات في العارض ومستويات عرض الموبايل، وتغيير لون العربية، والرجوع من غير حفظ، وفتح الرالي من الجراج. |
| `rally.py` | تشغيل المسارين، والبنزين والفرامل والتوجيه باللمس، والإيقاف والإعادة، وحفظ المكافأة وفتح برق. |
| `sprint.py` | سواقة المسافة كاملة بدواسة اللمس، إيقاف مؤقت، عقوبات البوابات، أفضل وقت، صرف المكافأة مرة واحدة، أوضاع الفتيس. |
| `upgrade.py` | إنشاء حفظ فعلي من ملفات v107 ثم فتح ملفات v108 على نفس نطاق WebView والتحقق من الرصيد والهدف واللون واستكمال المشوار بعد الرالي. |
| `apk_web.py` | تحميل ملفات الويب من داخل الـAPK في Chromium، التنقل بالخريطة، الرجوع من القوائم، وحفظ اللغة. |

اختبارات القصة بتحرّك اللاعب للعلامات باستخدام أدوات الاختبار الموجودة في اللعبة. اختبار الرالي بيجرّب التحكم باللمس وبعدها بيسرّع الوقت بين النقاط جوه الاختبار. كود الإسراع ده خارج ملفات اللعبة والـAPK. اختبار الكورنيش بيسوق المسافة كلها بدواسة اللمس.

## تجربة التحديث على أندرويد

اتجرّب تثبيت v107 وبعدين تحديثها إلى v108 من غير حذف على محاكي Android 10 ‏(API 29). مدير حزم أندرويد سجّل نفس وقت أول تثبيت ورقم الإصدار اتغيّر إلى 108. اختبار بقاء الرصيد والهدف واللون اتعمل في Chromium بملفات النسختين على نفس العنوان. أداء الرسومات والحرارة على موبايل فعلي لسه محتاج تجربة.

على محاكي أو جهاز اختبار متصل فيه v107 المنشورة، قارن `firstInstallTime` و`versionCode` قبل التحديث وبعده. لو دي أول مرة، ابدأ بتثبيت `releases/BelalGame-v107.apk`.

```bash
adb shell dumpsys package com.belal.game.mobile | grep -E 'firstInstallTime|versionCode'
adb install -r releases/BelalGame-v108.apk
adb shell dumpsys package com.belal.game.mobile | grep -E 'firstInstallTime|versionCode'
adb shell am start -a android.intent.action.MAIN -c android.intent.category.LAUNCHER \
  -n com.belal.game.mobile/com.belal.game.MainActivity
```
