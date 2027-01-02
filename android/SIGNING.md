# توقيع شوارع بلال v117-marina

التطبيق المستقل `com.belal.game.mobile.v113` وتحديث `com.belal.game.mobile` في [نسخة v117-marina](https://github.com/xscorpion01/belal-game-toolkit/tree/marina/v117) فيهما نفس ملفات اللعبة والمشغّل. الاتنين موقّعين بشهادة الاختبار اللي استُخدمت في v107 إلى v110. مفتاح التوقيع الخاص وكلمة السر خارج المشروع.

- لو عايز تثبّت اللعبة جنب إصدار قديم، نزّل `BelalGame-v117-marina.apk`. له حفظ منفصل عن المدينة. لو عندك تجربة المارينا المستقلة من `downloads/v113`، بيحدّثها بنفس المعرّف.
- لو بتحدّث v107 إلى v110 المنشورة بنفس الشهادة، نزّل `BelalGame-v117-marina-update.apk`. تقدر تثبّته فوق التطبيق وتصدّر تقدّمك من زر **نقل الحفظ**.
- v111 المنشورة على GitHub لها شهادة مختلفة. إصدارات المدينة v112 لحد v117 لها معرّف منفصل وشهادة أخرى. استخدم التطبيق المستقل في الحالتين وسيب الحفظ القديم على جهازك.

## بناء محلي

بعد تجهيز [بيئة أندرويد ومفتاحك](README.md)، من جذر المشروع على Linux شغّل الأوامر دي. اختار مكان المفتاح على جهازك ونسخة أدوات البناء المناسبة.

```bash
export ANDROID_JAR="$ANDROID_HOME/platforms/android-34/android.jar"
export KEYSTORE="$HOME/belal-mobile.p12"
export PATH="$ANDROID_HOME/build-tools/34.0.0:$PATH"
read -rsp 'Keystore password ' KS_PASS && export KS_PASS
bash tools/build-apk.sh
unset KS_PASS
apksigner verify --verbose --print-certs releases/BelalGame-v117-marina.apk
(cd releases && sha256sum --check SHA256SUMS)
```

البناء بمفتاح جديد بيطلع التطبيق المستقل. لإنتاج الملفّين بمفتاح v107 إلى v110، استخدم `BUILD_UPGRADE=1 bash tools/build-apk.sh` مكان أمر البناء. السكربت بيفحص بصمة SHA-256 لشهادة التوقيع قبل تجهيز تحديث الحزمة القديمة.

```text
15eaa5cadd9773fcd75c56ee8329322e1396bf9e5e453ca83822e37d4b2199ae
```

دي بصمة الشهادة العامة. كل APK ليه بصمة ملف مختلفة في [SHA256SUMS](../releases/SHA256SUMS). احتفظ بمفتاح أي إصدار محلي خارج المشروع عشان تقدر تحدّثه بعدين.

## مفتاح إصدارات المدينة

المشغّل في `android/AndroidManifest.xml` محتفظ بمعرّف `com.belal.game.mobile.v112`. لو صاحب توقيع المدينة بنى اللعبة بنفس مفتاح v112 لحد v117، السكربت بينتج كمان `BelalGame-v117-marina-city.apk` لنفس الحزمة بعد فحص بصمة الشهادة التالية.

```text
20ba9b13e1a0f96d7d358fc9c4a196898ec595d0ec801cfaa54f46eb160b0ba2
```

ملف المدينة ده مش ضمن تنزيلات المارينا. كل شهادة عامة بتعرّف التوقيع، وبتحتاج المفتاح الخاص المطابق عشان توقّع تحديثًا. ما ترفعش كلمة السر أو ملف المفتاح على GitHub.
