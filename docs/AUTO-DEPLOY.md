# تحديثات GitHub التلقائية

فرع الإنتاج: main. افتح Pull Request للتعديلات؛ الفروع وطلبات المراجعة تُختبر دون نشر. بعد دمج التعديل أو دفعه إلى main: typecheck → lint →42اختبارتكامل →build →23اختبارمتصفح →Docker build واختبارتشغيل384MiB/0.75CPU →نشرimage علىghcr.io/osayd1040/model بوسمين SHA وproduction →استدعاءwebhookالخدمةالمحددة →التحقق من/api/healthحتىتطابقrevisionمعنفسGitHubSHA.

البناء في GitHub Actions وليس على VPS. EasyPanel يسحب الصورة الجاهزة ويعيد تشغيل saifi/web فقط. التخزين /data يبقىvolumeدائمًا؛ لا يحذفworkflowالحسابات أوالصور أوالأدوار. migrationsإضافيةومؤرخة؛ التغييراتغيرالمتوافقةتحتاجbackupوخطةنقلقبلالدمج.

## إعداد لمرة واحدة

1. اجعلحزمةGHCRالخاصةبالمصدرالعامpublicحتىيسحبهاEasyPanelدونPAT. الصورةتحتويالكودوالمكتباتفقط،لا أسرارSMTP أوبياناتمستخدمين.
2. Source فيsaifi/web: Docker Image = ghcr.io/osayd1040/model:production. replicaواحدة،volumeمخصص/data،HTTPSdomainوAPP_ORIGINمتطابقان.
3. فيGitHubActions: أضفrepositorysecret باسمEASYPANEL_DEPLOY_URL بقيمةDeploymentTriggerURLالخاصةبخدمةsaifi/web فقط. يجبHTTPS. لاتضعAPIkeyعامًاللوحةولاtokenفيالكودأوالسجلات.
4. أضفrepositoryvariable باسمSAIFI_PUBLIC_URL لقيمةoriginالمنصةHTTPS.
5. GITHUB_TOKENالقصيرالعمرينشرالصورةبصلاحيةpackages:writeداخلjobفقط. لاPATولااشتراكجديدولاخدمةإضافيةعلىVPS.
6. workflow_dispatch منفرعالإعدادمعdeploy=falseيسمحبنشرالصورةالأولىلتهيئةEasyPanel. بعدالإعداداختبرالنشرالكاملثمادمجmain.

## يوميًا

عدّلالكودعلىmainأوادمجPR؛ لاZIPولاخطوةرفعمتكررة. النشرليسفوريًالايختبر: يستغرقوقتالفحوصوالبناء. فشلالفحوصيمنعإرسالdeploymenttrigger؛ فشلhealthبعدطلبالنشريرجعCIفاشلًاولايدعيالنجاح. pending/failedيعنيالمراجعةفيActionsوEasyPanelLogs.

## الرجوع

غيّرImageفيEasyPanelإلىghcr.io/osayd1040/model:COMMIT_SHAللنسخةالسابقةثمDeploy،معنفسvolume. لايتضمنهذاالتراجععكسمخططDB؛ إذاكانغيرمتوافقاتبعMIGRATION.mdواسترجعbackupإلىvolumeجديد. يمكنإعادةنفسSHAبوضوحوفحصhealth. الحفظالمتسلسللعملياتproductionيمنعنشرنسخةأقدمبعدالأحدثبسببسباقjobs.

## عندنقلVPS

انقلimage/dataوإعداداتالبريدومفتاحالجلسةكمافيMIGRATION.md. حدّثEASYPANEL_DEPLOY_URLوSAIFI_PUBLIC_URLفقطللوجهةالجديدة؛ لايتطلبتغييرالكودأوحساباتالمستخدمين. غيّرالعنوانعندالقطعالنهائي،ولاتنشرإلىسيرفرينلهماقاعدتانمستقلتان.

Vercel: vercel.json يعطّل نشر Git التلقائي للنسخة القديمة. موقع الإنتاج الكامل يعمل عبر EasyPanel؛ لا يُنشر هذا الخادم كواجهة ساكنة على Vercel.
