# شوارع بلال على أندرويد

نسخة v117-marina فيها لعبة الويب كاملة في `assets/www/`. تطبيق أندرويد بيقدّمها إلى WebView محليًا على `https://game.local/index.html`. ملف `classes.dex` وأيقونات المدينة من APK v106 اللي قدّمه صاحب المشروع. ملفات Java الأصلية ما كانتش ضمن المواد المتاحة. لتعديل صفحة اللعبة اشتغل في [src/](../src/)، وعدّل ملفات الرالي والجراج والمارينا ونقل الحفظ والتنسيق في [game/](../game/). أيقونة المارينا مرسومة في `res/drawable/ic_marina.xml`. أداة البناء بتجمّع الأجزاء وبتستخدم نفس مشغّل أندرويد.

| الخاصية | القيمة |
| --- | --- |
| التطبيق المستقل | `com.belal.game.mobile.v113` |
| تحديث v107 إلى v110 | `com.belal.game.mobile` |
| Activity | `com.belal.game.MainActivity` |
| إصدار التطبيق | 117 |
| الحد الأدنى المعلن | API 21 |
| الإصدار المستهدف | API 34 |
| العرض | أفقي، WebView حديث مع WebGL 1 مطلوب |

نسخة `BelalGame-v117-marina.apk` بتحدّث تجربة المارينا المستقلة من `downloads/v113` وبتتثبّت جنب إصدارات المدينة. نسخة `BelalGame-v117-marina-update.apk` للتحديث فوق v107 إلى v110 بنفس التوقيع. التطبيقان بنفس الشهادة والمحتوى. إصدارات المدينة من v111 لحد v117 المنشورة على GitHub بتوقيع مختلف، فاختار التطبيق المستقل واحتفظ بالقديم بحفظه. فيه [شرح لاختيار الحزمة وبصمة الشهادة](SIGNING.md).

كل معرّف ليه مساحة حفظ مستقلة. من شاشة بداية v117-marina تقدر تنقل كود بين النسختين أو الويب. التصدير بيحتاج نسخة فيها زر **نقل الحفظ**. التطبيق ما بيقرأش بيانات تطبيقات تانية. [شرح الخطوات](../releases/README.md#نقل-الحفظ).

## إعادة البناء

استخدم Linux مع Node.js 20 أو أحدث وPython 3 وJDK 17 وAndroid SDK. ضيف مجلد Build Tools اللي فيه `aapt` و`zipalign` و`apksigner` إلى PATH. شغّل الأوامر من جذر المستودع.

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
tools/build-apk.sh
unset KS_PASS
python3 tests/package.py
```

البناء الافتراضي بيحدّث `releases/BelalGame-v117-marina.apk` وملف `SHA256SUMS` بعد مراجعة التوقيع والمحاذاة. لمفتاح v107 لحد v110 فقط، شغّل `BUILD_UPGRADE=1 tools/build-apk.sh` بدل أمر البناء لإنتاج الملفّين. غيّر رقم الإصدار واسم ملف الإخراج عند تجهيز إصدار جديد. الامتداد `.idsig` وملفات التوقيع الخاصة خارج ملفات المشروع المنشورة.

الملف `tools/offline.py` بينسخ [كود القرار](../js/09-branch-choice.js) من المشروع إلى `game/branch-choice.js` وبيحدّث قائمة الملفات. عدّل النسخة الموجودة في `js/` وشغّل الأمر قبل اختبارات المتصفح. في نسخة الويب المنفصلة، السكريبت بيستخدم الملف المرفق.

لتجهيز نسختي الويب والموديلات بعد تعديل اللعبة، شغّل الأوامر دي من جذر المشروع. الاختبار بيفكّ كل ملف لوحده وبيشغّل أدوات البناء منه ويتأكد إن النتيجة مطابقة.

```bash
node tools/build-game.mjs
python3 tools/offline.py
node tools/export-models.mjs
python3 tools/pack-downloads.py
python3 tests/downloads.py
```

هتلاقي الملفين والبصمات في `releases/downloads/`.

## الاختبارات

اختبارات Node.js بتراجع ارتفاعات الكثبان وترتيب رسم الصحرا، والتصادم، ورسم أجزاء المدينة حسب الكاميرا، وبوابات التحدي، والـ١٨ ملف بصيغة GLB. بتراجع سحب الركّاب، وتأثير سرعة الإطارات على السواقة، وترتيب الجِت سكي، واستكمال السباق، ومنع الدفع مرتين على نفس الصندوق. بتختبر كمان استرجاع المجسّمات بعد مشاهد القصة، وتنضيف الكمائن، والخروج من المطاردة، وقراءة تسجيلات الشبح، وحفظ الميدالية. وبتقارن أول ١٥٠ ألف قيمة من مولّد المدينة بالإصدار السابق، وبتراجع اختيار الحارات في حالة تكرار نفس الرقم، وساعة اللعبة. كمان بتراجع حجز المشاوير، وتوقيت الرالي وترتيب المنافسين، ونهايات القصة. اختبار الحزمة بيقارن كل ملف في اللعبة وملف المشغّل بالنسخ الموجودة في التطبيق.

```bash
node --test tests/*.test.cjs
python3 tests/package.py
(cd releases && sha256sum --check SHA256SUMS)
apksigner verify --verbose releases/BelalGame-v117-marina.apk
zipalign -c 4 releases/BelalGame-v117-marina.apk
```

الـAPK الجديد وملفّات ZIP بتتنشر [في فرع تنزيلات الإصدار](https://github.com/xscorpion01/belal-game-toolkit/tree/downloads/v117-marina). حطّ ملفات الـAPK المطابقة لـ`SHA256SUMS` في `releases/` أو ابنِ النسخة المحلية قبل الاختبارات. اختبارات المقارنة محتاجة كمان الحزم القديمة v107 لحد v111 من المستودع. من v112 لحد v117 استخدم المرفقات في صفحة كل إصدار. خليك حريص تميّز نسخة المدينة v113 عن تجربة المارينا اللي ليها نفس اسم الملف. في اختبار نقل الحفظ، لو ملف التحديث مش موجود الاختبار بيفتح التطبيق المستقل مرتين بمخزنين مستقلين.

لاختبارات المتصفح استخدم Python مع Playwright وChromium. شغّل `python3 -m http.server 3000` من الجذر في نافذة تانية. الاختبارات بتحفظ لقطاتها في `screenshots/` أو المسار اللي بتحدّده بمتغير `SHOTS`.

```bash
python3 -m pip install playwright
python3 -m playwright install chromium
python3 tests/mobile.py
python3 tests/shift.py
python3 tests/story.py
python3 tests/finale.py
python3 tests/rally.py
python3 tests/coast.py
python3 tests/marina.py
python3 tests/transfer.py
python3 tests/roadblock.py
python3 tests/garage.py
python3 tests/offline.py
python3 tests/sprint.py
python3 tests/apk_web.py
python3 tests/upgrade.py
UPGRADE_FROM=v108 python3 tests/upgrade.py
UPGRADE_FROM=v109 python3 tests/upgrade.py
UPGRADE_FROM=v110 python3 tests/upgrade.py
UPGRADE_FROM=v111 python3 tests/upgrade.py
for v in v112 v113 v114 v115 v116 v117; do
  gh release download "$v" -R xscorpion01/belal-game-toolkit -p "BelalGame-$v.apk" -D "releases/city/$v" --skip-existing || exit 1
  (cd "releases/city/$v" && sha256sum --check "../../SHA256SUMS-$v") || exit 1
  ORIGINAL_APK="releases/city/$v/BelalGame-$v.apk" UPGRADE_FROM=$v python3 tests/upgrade.py || exit 1
done
curl --fail -L https://raw.githubusercontent.com/xscorpion01/belal-game-toolkit/refs/heads/downloads/v113/BelalGame-v113.apk -o releases/marina-preview.apk
ORIGINAL_APK=releases/marina-preview.apk UPGRADE_FROM=v113-marina python3 tests/upgrade.py
python3 tests/jobs.py
python3 tests/city_modes.py
python3 tests/loading.py
JITLESS=1 python3 tests/loading.py
python3 tests/recovery.py
```

| الاختبار | التغطية |
| --- | --- |
| `mobile.py` | تشغيل الوضعين، استقلال الرصيد، قبول ورفض وتحصيل المشوار، تغيير اللون، حالة لمس البنزين والتوجيه بإصبعين، تحميل أصوات القصة. بيحط العربية عند نقطتي المشوار عشان يختبر التفاعل والدفع مباشرة. |
| `offline.py` | فتح اللعبة بعد قطع الاتصال، وتجربة الساحل ضد الساعة وتبديل الكاميرا، وقراءة مقطع صوتي جزئي، استكمال أول هدف بعد إعادة التشغيل والمشي ناحيته. |
| `shift.py` | قبول أول مشوارين في القصة، وحفظ الراكب والهدف قبل الركوب وبعده، وصرف الأجرة مرة واحدة. |
| `story.py` | ترتيب المشاهد من بعد مشاوير التاكسي لحد القرار الأخير، والخروج من الشقة للجراج. |
| `finale.py` | اختيار كل طريق، وتأجيل الطلب، وحفظ القرار، واستمرار الاسم بعد الفجر الأول واختفاؤه بعد التاني، والضغط على الكارت باللغتين. |
| `marina.py` | تشغيل ملفات الـAPK في Chromium. بيلمس أكتر من زر مع بعض، وبيختبر كل الأنشطة، واستكمال المهمة، ونقل الرصيد، والرجوع للراكب، وفقد سياق WebGL. لتسريع المشاوير بيكرّر نفس المدخلات بين الإطارات. |
| `transfer.py` | مشوار تاكسي ومهمة إنقاذ من مخزن مستقل، رفض كود ناقص، مراجعة وإلغاء وتراجع، الاحتفاظ بالرصيد والإعدادات والعودة لنفس الراكب. |
| `garage.py` | تدوير كل الموديلات في العارض ومستويات عرض الموبايل، وتغيير لون العربية، والرجوع من غير حفظ، وإعادة فتح الجراج ١٢ مرة بنفس زر القائمة، وفتح الرالي من الجراج. |
| `coast.py` | فتح موج GT من نتيجتين سابقتين وسباق الساحل، الجراج، الكاميرات، ستة مقاسات شاشة، واللعب ضد أفضل محاولة من غير تغيير الرصيد. |
| `roadblock.py` | اختبار ٥٠ كمين متتالي، نزول الضباط، فقدان أثر العربية وقراءة العدّاد على مقاسين وفتح الخريطة باللمس. |
| `rally.py` | تشغيل مساري الغروب والليل، والبنزين والفرامل والتوجيه باللمس، والإيقاف والإعادة، وحفظ المكافأة وفتح برق. |
| `sprint.py` | سواقة المسافة كاملة بدواسة اللمس، إيقاف مؤقت، عقوبات البوابات، أفضل وقت، صرف المكافأة مرة واحدة، أوضاع الفتيس. |
| `loading.py` | مقارنة تحميل المدينة كاملة وبتحديث الأحياء في نفس حزمة v117-marina، أعداد عناصر المدينة وسعة الفهارس والذاكرة، ومراحل التحميل الست واستقلال مولّد الخريطة. الخيار `JITLESS=1` بيجرّب التشغيل من غير مترجم JIT. |
| `recovery.py` | تعطيل WebGL بامتداد `WEBGL_lose_context` أثناء مشوار وعند تجهيز المدينة، وتجربة الزر في اللغتين وإعادة فتح نفس الطلب والرصيد بعد التحميل. |
| `upgrade.py` | إنشاء حفظ فعلي من ملفات v107 لحد v117 وتجربة المارينا السابقة ثم فتح ملفات v117-marina على نفس نطاق WebView والتحقق من الرصيد والهدف واللون واستكمال المشوار بعد الرالي. |
| `city_modes.py` | اختبار تأثير تغيير الجو والراديو على المهمات البحرية ومراجعة الفوانيس والدهان الدهبي بعد إعادة التشغيل. |
| `jobs.py` | اختيار الشغل وتعليقه واسترجاع الهدف، علاوة الشغل الخامس، الرادار، قيادة اليخت والدخول للمهمات والرجوع للرصيف. |
| `apk_web.py` | تحميل ملفات الويب من داخل الـAPK في Chromium، التنقل بالخريطة، الرجوع من القوائم، وحفظ اللغة. |

اختبارات القصة بتحرّك اللاعب للعلامات باستخدام أدوات الاختبار الموجودة في اللعبة. اختبار الرالي بيجرّب التحكم باللمس وبعدها بيسرّع الوقت بين النقاط جوه الاختبار. كود الإسراع ده خارج ملفات اللعبة والـAPK. اختبار الكورنيش بيسوق المسافة كلها بدواسة اللمس.

## ملاحظات عن WebView

في محاكي Android 10 بنظام x86 وWebView 74، وصل عدّاد توليد المدينة إلى `2147483647` وفضل ثابت. اختيار الحارة فضل بيرجع ٩ وهي حارة مرفوضة، فالبناء وقف. الجمع على جزئين من ١٦ بت بيحافظ على نفس التسلسل، واختيار طريق جانبي بيتوقّف بعد ١٦ محاولة وبيستخدم حارة بديلة صالحة. اختبار `tests/traffic.test.cjs` بيغطّي الحالتين. اختبار `tests/loading.py` بيراجع نفس أعداد عناصر المدينة وسعة فهارس الرسم. بيانات رؤوس الأحياء القريبة بتتجدّد مع حركة الكاميرا جوّه مخزن افتراضي سعته ١٠٬٤٠٠٬٠٠٠ بايت على أجهزة WebGL اللي بتدعم فهارس ٣٢ بت. الأرقام دي خاصة بالرسومات وقياس وقت التحميل بيتأثر بضغط المعالج وإعداداته.

## تجربة التحديث على أندرويد

نسخة v117-marina اتثبّتت فوق تجربة المارينا المستقلة v113 وفوق نسختها المتوافقة مع v107 لحد v110. توقيت أول تثبيت للحزمتين فضل زي ما هو. اتأكدنا من ظهور وقت الإنقاذ ونقطة استكمال سباق العوّامات بعد التحديث، ونسخة المدينة الرسمية v117 فضلت مثبّتة جنبهم.

تجربة المارينا السابقة v113 اتجرّبت على محاكي Android 10 ‏(API 29) بنظام Android System WebView 74. جرّبنا نسخ كود الحفظ بين التطبيقين، التراجع، اللصق من قائمة أندرويد، واستكمال الإنقاذ لحد فتح السباق. اختبارات `upgrade.py` بتقيس توافق بيانات الويب على نفس العنوان. قياس الحرارة واستهلاك البطارية ومعدل الإطارات على موبايل فعلي لسه محتاج تجربة.

[شاشة المارينا على أندرويد](../docs/screenshots/android-marina.png)

لقطات السواقة دي من اختبار v109 على نفس المحاكي.

| الجولة الحرة على محاكي أندرويد ١٠ | بعد سحب البنزين |
| --- | --- |
| ![الجولة الحرة بعد التحميل](../docs/screenshots/android10.png) | ![العربية بتتحرك في المدينة](../docs/screenshots/android10-drive.png) |

على محاكي أو جهاز اختبار متصل فيه v107 أو v108 أو v109 أو v110 المنشورة، قارن `firstInstallTime` و`versionCode` قبل التحديث وبعده. لو دي أول مرة، ابدأ بتثبيت `releases/BelalGame-v107.apk`.

```bash
adb shell dumpsys package com.belal.game.mobile | grep -E 'firstInstallTime|versionCode'
adb install -r releases/BelalGame-v117-marina-update.apk
adb shell dumpsys package com.belal.game.mobile | grep -E 'firstInstallTime|versionCode'
adb shell am start -a android.intent.action.MAIN -c android.intent.category.LAUNCHER \
  -n com.belal.game.mobile/com.belal.game.MainActivity
```
