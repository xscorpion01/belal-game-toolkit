# المصادر

كل لينك هنا اتفتح فعلًا، ومكتوب جنبه بيدعم إيه.

## الكاميرا

- [كود كاميرا جي تي ايه ٣ (re3)](https://github.com/nosro1/re3/blob/ead2747e/src/core/Cam.cpp) — المسافة على رجلك، معدل اللف، واللف 25 درجة حول الحيطة.
- [محاضرة نوتي دوج عن الكاميرات، GDC 2011](https://gameenginebook.com/resources/gameconn2011-final.pdf) — نابض مخمد حرجًا وتصادم بالمجالات.
- [ملفات كاميرات جي تي ايه ٥](https://raw.githubusercontent.com/Goodvibes74/gta5-under-the-hood/main/docs/rendering/cameras.md) — 18 كاميرا للمشي و73 للعربيات و71 للتصويب.
- [Juicing Your Cameras with Math، GDC 2016](http://www.mathforgameprogrammers.com/gdc2016/GDC2016_Eiserloh_Squirrel_JuicingYourCameras.pdf) — الرجة بمقياس صدمة يتناقص.

## الكاوتش والعربيات

- [Car Physics، Marco Monster](https://rmgi.blog/marco-monster-car-physics/) — زوايا الانزلاق لكل محور ومنحنى التماسك.
- [The Physics of Racing، جزء 10](https://www.tsracing.com/Techtips/Physics10.aspx) و[جزء 22](https://www.tsracing.com/Techtips/Physics22.aspx) — زاوية التماسك ومعادلة ماجيك فورمولا.
- [شرح handling.meta](https://gtamods.com/wiki/Handling.meta) و[قيم جي تي ايه ٥](https://fivem-tools.com/blog/handling-meta-explained) — متوسط 692 عربية وأرقام عربيات الدريفت.
- [فيزيك العربيات في جي تي ايه ٥](https://raw.githubusercontent.com/Goodvibes74/gta5-under-the-hood/main/docs/physics/vehicle-handling.md) — 254 مدخل أساسي.
- [Unity WheelCollider](https://docs.unity3d.com/6000.0/Documentation/Manual/class-WheelCollider.html)، [Godot VehicleBody3D](https://docs.godotengine.org/en/stable/classes/class_vehiclebody3d.html)، [cannon-es RaycastVehicle](https://pmndrs.github.io/cannon-es/docs/classes/RaycastVehicle.html)، [OpenRW](https://github.com/rwengine/openrw/blob/main/rwengine/src/objects/VehicleObject.cpp).

## العالم والذكاء

- [أحداث جي تي ايه ٥](https://raw.githubusercontent.com/Goodvibes74/gta5-under-the-hood/main/docs/ai/perception-and-events.md) — جدول 48 حدث.
- [الإدراك والقتال](https://raw.githubusercontent.com/Goodvibes74/gta5-under-the-hood/main/docs/ai/combat-and-perception.md) — 60 متر نظر وسمع و180 درجة.
- [المطاردة والشرطة](https://raw.githubusercontent.com/Goodvibes74/gta5-under-the-hood/main/docs/ai/wanted-level-and-police.md) — 42 جريمة و25 لازم حد يشوفها.
- [تكلفة الذكاء والتفصيل](https://raw.githubusercontent.com/Goodvibes74/gta5-under-the-hood/main/docs/ai/ai-cost-and-lod.md) — سقف 200 بيد و4 لـ10 عربيات بتتحدث في الفريم.
- [سواقة الذكاء](https://raw.githubusercontent.com/Goodvibes74/gta5-under-the-hood/main/docs/ai/driving.md) و[الكثافة والزحمة](https://raw.githubusercontent.com/Goodvibes74/gta5-under-the-hood/main/docs/entities/spawning/vehicle-generators-and-traffic.md).
- [Vision Zones، Game AI Pro](http://www.gameaipro.com/GameAIPro2/GameAIPro2_Chapter04_Vision_Zones_and_Object_Identification_Certainty.pdf)، [الشخصيات الخلفية](http://www.gameaipro.com/GameAIPro/GameAIPro_Chapter36_Breathing_Life_into_Your_Background_Characters.pdf).
- [IDM](https://traffic-simulation.de/info/info_IDM.html)، [MOBIL](https://traffic-simulation.de/info/info_MOBIL.html)، [Helbing](https://www.nature.com/articles/35035023).

## المهمات

- [تشريح مهمة في جي تي ايه ٥](https://raw.githubusercontent.com/Goodvibes74/gta5-under-the-hood/main/docs/gameplay/missions/mission-anatomy.md) — 11 لـ17 مرحلة، 4 لـ9 نقاط تفتيش، 13 لـ27 سبب فشل.
- [الفشل والإعادة](https://github.com/drunderscore/GTA-Research/blob/master/Mission-Fail-Retry-Research.md).
- [دروس تصميم مهمات عالم مفتوح](https://www.gamedeveloper.com/design/open-world-mission-design-learnings-from-assassin-s-creed-iii) و[الموت مش شرط الفشل الوحيد](https://www.gamedeveloper.com/design/cheating-death-accommodating-player-failure-and-recovery).
- [مهمات العربيات في جي تي ايه](https://gta.wiki/w/Vehicle_Missions) — المؤقت محسوب على المسافة، 12 مستوى، والمكافأة في الآخر.

## الأنيميشن والمشي

- [اللف في المكان، Epic](https://dev.epicgames.com/community/learning/tutorials/nOJx/unreal-engine-implementing-character-turn-in-place-animation).
- [إعدادات المشي في أنريل](https://raw.githubusercontent.com/remiphilippe/mcp-unreal/main/docs/ue5.7/UCharacterMovementComponent.md).
- [Motion Matching، GDC 2016](https://gdcvault.com/play/1023280/Motion-Matching-and-The-Road).
- [إيقاع المشي البشري](https://pmc.ncbi.nlm.nih.gov/articles/PMC6029645/).

## الويب والأداء

- [Fix Your Timestep](https://gafferongames.com/post/fix_your_timestep/).
- [WebGL best practices](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices).
- [PlayCanvas guidelines](https://developer.playcanvas.com/user-manual/optimization/guidelines/).
- [سقف ذاكرة V8](https://v8.dev/blog/heap-size-limit).
- [متطلبات جي تي ايه ٥](https://support.rockstargames.com/articles/lMQXeP2Z1mN3g9oZiBZFR/grand-theft-auto-v-pc-system-requirements)، [تكلفة اللعبة](https://www.ibtimes.com/gta-5-costs-265-million-develop-market-making-it-most-expensive-video-game-ever-produced-report).

## الموبايل

- [سقف الأداء في WebGL على الموبايل](https://ximmersion.dev/blogs/webgl-on-mobile-performance-budget) — 16 و33 مللي، 50 لـ100 نداء، 100 لـ200 ألف مثلث، 50 لـ80 ميجا تكستشر.
- [سقف الفريم في يونتي](https://unity.hepha.dev/export-mobile/mobile-performance) و[ميزانية الألعاب الموبايل](https://docs.mint.gg/guides/unity-lod-groups-mesh-combining-and-mobile-3d-glb-optimization-guide).
- [مراجعة جي تي ايه ٣ على أندرويد](https://www.androidpolice.com/2011/12/18/review-grand-theft-auto-iii-for-android-brings-criminal-shenanigans-to-the-palm-of-your-hand/) و[مراجعة سان أندرياس](https://www.androidauthority.com/grand-theft-auto-san-andreas-android-review-326766/).
- [دراسة عصا التحكم الافتراضية](https://dl.acm.org/doi/fullHtml/10.1145/3623264.3624461) — 40 لاعب و180 يوم ومليونين فريم.
- [مساحة اللمس في آبل](https://developer.apple.com/design/human-interface-guidelines/buttons.md) — 44×44 نقطة.
- [سياسة التشغيل التلقائي للصوت](https://developer.chrome.com/blog/web-audio-autoplay)، [baseLatency](https://developer.mozilla.org/en-US/docs/Web/API/AudioContext/baseLatency)، [واجهة الحرارة في أندرويد](https://developer.android.google.cn/games/optimize/adpf/thermal).

## المحتوى والمدينة

- [إزاي روكستار بنت مدينة جي تي ايه ٥](https://www.techradar.com/news/gaming/the-tech-that-built-an-empire-how-rockstar-created-the-world-of-gta-5-1181281/2).
- [الكيتات والإرهاق البصري، Joel Burgess](https://80.lv/articles/building-huge-open-worlds-modularity-kits-art-fatigue)، [أرقام كيت البيئة](https://www.skyroidstudios.com/insights/modular-environment-design-games).
- [القاهرة من الشارع](https://egyptianstreets.com/2026/07/05/how-cairos-chaos-became-part-of-its-appeal/)، [التوكتوك في مصر](https://en.wikipedia.org/wiki/Tuk_tuk)، [خطوط الميكروباص](https://ezayarooh.com/ar/articles/%D8%AF%D9%84%D9%8A%D9%84-%D8%AE%D8%B7%D9%88%D8%B7-%D8%A7%D9%84%D9%85%D9%8A%D9%83%D8%B1%D9%88%D8%A8%D8%A7%D8%B5-%D9%81%D9%8A-%D9%85%D8%B5%D8%B1-2026_-%D8%AE%D8%B1%D9%8A%D8%B7%D8%AA%D9%83-%D8%A7%D9%84%D8%B4%D8%A7%D9%85%D9%84%D8%A9-%D9%84%D9%83%D9%84-%D8%A7%D9%84%D9%85%D9%88%D8%A7%D9%82%D9%81-%D9%88%D8%A7%D9%84%D9%85%D8%B3%D8%A7%D8%B1%D8%A7%D8%AA/)، [تسجيل ميدان العتبة](https://freesound.org/people/AhmadAiuby/sounds/683118/).

## الاقتصاد والقتال

- [دفعات مهام جي تي ايه ٥](https://progressbar.gg/gta5/guides/missions/).
- [أسعار العقارات واستردادها](https://gtaforums.com/topic/598150-spoilers-breakdown-of-properties-including-bang-for-your-buck/).
- [روكستار بتنصّف فلوس المهام المتكررة](https://www.gamespot.com/articles/gta-online-now-halves-money-earnt-from-repeated-missions-confirms-rockstar/1100-6415674/).
- [مساعدة التصويب في الشوترات](https://gamedev.stackexchange.com/questions/1083/what-makes-aiming-in-a-console-first-person-shooter-feel-good).
- [بناء تجارب FPS على الموبايل](https://www.gamedeveloper.com/game-platforms/ux-deep-dive-painful-reality-of-building-fps-experiences-on-mobile-part-1) — 40 بكسل.
