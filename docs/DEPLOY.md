# نشر EasyPanel

البنية المعتمدة هي الحاوية الكاملة، وليست nginx frontend-only. Project saifi وخدمة web مستقلان عن automations.

1. احفظ baseline: استخدام RAM/CPU/disk وMemAvailable وDocker stats للخدمات الحالية من دون تغييرها. القراءة المشاهدة 81.3%، 3.0/3.7GB، CPU2.5%، disk60.4%؛ لا تكفي وحدها لإثبات السعة.
2. المصدر Docker Image: ghcr.io/osayd1040/model:production. GitHub Actions يبني ويختبر خارج السيرفر، وينشر الوسم SHA للإرجاع والوسم production للتحديث. اربط Deployment Trigger بخدمة saifi/web وحدها وفق AUTO-DEPLOY.md؛ لا ترفع ZIP في التحديثات اليومية.
3. أضف Volume مخصصًا عند /data، بمالك UID/GID1000. لا تستخدم Volume من أي مشروع آخر. لا تنشر منفذ الحاوية مباشرة؛ الهدف الداخلي 8787 عبر proxy EasyPanel.
4. اربط عنوان HTTPS التلقائي المتاح في EasyPanel. APP_ORIGIN يساوي origin الدقيق بلا slash. الكود لا يحتوي IP السيرفر. لا يلزم شراء نطاق.
5. أدخل NODE_ENV=production وDATA_DIR=/data وSMTP_HOST=smtp.gmail.com وSMTP_PORT=587 وSMTP_USER وSMTP_PASS (كلمة مرور تطبيق) وSMTP_FROM. لا تضع أسرارًا في Git أو VITE_. يبدأ مفتاح الجلسة عشوائيًا ويحفظ على /data/auth-secret.
6. ابدأ replica واحدة فقط على نفس volume؛ SQLite مناسب لحاوية واحدة على قرص محلي، لا NFS ولا نسخ web متوازية. WAL، foreign keys، FULL durability، busy timeout، وفهارس. النقل إلى VPS أكبر لا يغيّر البنية. لا ندعي توسعًا أفقيًا غير محدود.
7. حد الذاكرة الابتدائي 384MiB والـCPU0.75 هما سقف حماية قابل للتقييم، وليسا ضمان أداء. لا تعتمد النشر إذا اقترب من OOM، ظهرت أخطاء، تأثرت الخدمات الحالية أو زادت latency مع الضغط. لا تقلل السقف لتعويض عجز الموارد. لا تشغّل اختبار ضغط مكثف على السيرفر المشترك؛ ابدأ بقياس محافظ محدود وتوقف عند تدهور.
8. تحقق من /api/health والحسابات والتأكيد والاسترجاع وإخفاء التواصل والصور بعد إلغاء النشر. تحقق من أن proxy يزيل/يضيف IP صحيحًا؛ TRUST_PROXY=0 يجمع حد الحسابات لكل العملاء بأمان حتى يتم التحقق. لا تفعّل TRUST_PROXY=1 إلا بعد إثبات أن آخر X-Forwarded-For هو العميل الموثوق. لا تكشف endpoint مباشرًا يتجاوز proxy.
9. شغّل نسخة احتياطية واسترجعها في volume معزول. راقب موارد الخدمات الحالية بعد النشر وقارن baseline. لا ترسل للعميل قبل اجتياز هذه الشروط.

الإدارة تُمنح من console الحاوية إلى بريد مؤكد حقيقي: node scripts/admin.mjs grant EMAIL. لا admin افتراضي ولا ترقية ذاتية. يسجل الإجراء في audit.

Rollback: أعد image السابقة فقط مع نفس volume إذا كانت migrations متوافقة؛ لا تعكس migration بحذف البيانات. في تغيير غير متوافق، أوقف saifi/web وحده، استرجع backup إلى volume جديد ثم شغّل الصورة المطابقة. اترك automations كما هو.

## إعداد الخدمة المعتمد في EasyPanel

- Image: ghcr.io/osayd1040/model:production، والمنفذ الداخلي 8787 عبر HTTPS proxy، دون أي Ports منشورة مباشرة.
- Replicas=1 وZero Downtime=off؛ يتوقف الإصدار السابق قبل الجديد لتجنب تشغيل ترحيلين ونسختين على قاعدة SQLite. قد يظهر انقطاع قصير أثناء التحديث.
- Memory reservation=128MB، limit=384MB، CPU reservation=0.1 وlimit=0.75.
- وحدتا تخزين مستقلتان: data إلى /data، وbackups إلى /backups، بمالك الحاوية UID1000.
- TRUST_PROXY=1 خلف Traefik المباشر الذي يضيف عنوان العميل في آخر X-Forwarded-For؛ تُتجاهل القيم السابقة التي يضيفها العميل. لا تضع CDN أمامه دون إعادة تقييم هذه الثقة.
- مهمة daily-data-backup بجدول 0 2 * * * بحسب توقيت السيرفر، تنفذ:

```sh
node /app/scripts/backup.mjs /data "/backups/$(date -u +%Y%m%dT%H%M%SZ)"
```

هذه النسخ على السيرفر نفسه؛ تحمي من أخطاء البيانات وتساعد النقل، لكنها لا تحمي من فقد السيرفر أو قرصه. لم تُفعّل خدمة تخزين مدفوعة. انقل نسخة مشفرة إلى جهاز مستقل وراقب مساحة النسخ دوريًا؛ لا يوجد حذف تلقائي للنسخ في هذه المهمة.

