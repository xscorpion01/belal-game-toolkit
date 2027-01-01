# توقيع الإصدار بمفتاحك

الإصدارات v107–v110 اتوقّعت بمفتاح `belal-mobile.p12` اللي على جهازك. v111 اتنشر بمفتاح جديد لأن
المفتاح مش موجود في المستودع ولا في أي مكان تاني، ومعناه إن حد عنده v110 لازم يشيلها قبل ما يثبّت
v111. لو عايز ترجّع سلسلة التحديث لمفتاحك، نفّذ الخمس أوامر دي على الجهاز اللي فيه `belal-mobile.p12`
و SDK أندرويد، وهيطلع لك APK متوقّع بمفتاحك من نفس كود v111.

```bash
git clone https://github.com/xscorpion01/belal-game-toolkit.git && cd belal-game-toolkit && git checkout v111
export ANDROID_JAR="$ANDROID_HOME/platforms/android-34/android.jar" KEYSTORE="$HOME/belal-mobile.p12" PATH="$ANDROID_HOME/build-tools/34.0.0:$PATH"
read -rsp 'Keystore password: ' KS_PASS && export KS_PASS
bash tools/build-apk.sh
sha256sum releases/BelalGame-v111.apk && apksigner verify --print-certs releases/BelalGame-v111.apk | head -3
```

كلمة السر بتتكتب عند الطلب ومش بتتحط في أي أمر ومش بتتسجل. آخر أمر بيطبع بصمة الملف وبصمة الشهادة؛
ابعت الملف `releases/BelalGame-v111.apk` والسطرين دول، والباقي علينا: نعيد النشر بنفس الكود تحت رقم
v112 بتوقيعك، وساعتها التحديث بيمشي فوق v110 من غير ما حد يشيل حاجة.

لو الجهاز مش فيه `ANDROID_HOME`، غيّر المسار في السطر التاني للمكان اللي فيه `build-tools/34.0.0`
و `platforms/android-34`. السكربت بيبني صفحة اللعبة الأول (`node tools/build-game.mjs`) وبيتحقق من
التوقيع والمحاذاة قبل ما ينقل الملف لمجلد `releases/`.
