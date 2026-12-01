# السيفي جروب — منصة المودلز

منصة عربية RTL للمودلز فقط. الرئيسية تعريفية بصورة الكاميرا، والدليل في /explore. تجوال محلي، عنابي، وضع فاتح أساسي وداكن.

## التشغيل

حاوية Node واحدة: Hono + Better Auth + SQLite WAL / Drizzle + صور خاصة على Persistent Volume. لا تحتاج Cloudflare أو Clerk أو قاعدة بيانات مدفوعة. تستخدم Gmail الحالي لإرسال التأكيد والاسترجاع، ضمن حدود حسابه الفعلية.

Node 22.22+؛ npm ci ثم npm run dev:api وnpm run dev. البيانات المحلية في ../work/local-data. الحسابات حقيقية؛ يلزم SMTP لتسجيل حساب مؤكد. لا توجد ملفات مودلز تجريبية في الإنتاج. لا تضع أسرارًا في VITE_*.

للبناء: npm run build ثم npm run build:server ثم docker build -t saifi:COMMIT . . للبناء منخفض الضغط على السيرفر، استخدم حزمة saifi-easypanel الجاهزة من CI؛ Dockerfile الخاص بها ينسخ الناتج ومكتبات Linux الجاهزة دون npm install أو تجميع على السيرفر.

## التحقق

npm run typecheck، npm run lint، npm test، npm run test:e2e. الاختبارات تشمل SQLite الحقيقي، مكتبة الحسابات الحقيقية مع بريد اختبار معزول، وتأكيد البريد والصلاحيات والصور والنسخ والاسترجاع. scripts/benchmark.ts ينشئ بيانات معزولة فقط ويقيس HTTP وRSS؛ لا يشغل ضد الإنتاج.

اقرأ [النشر](docs/DEPLOY.md)، [الحسابات](docs/AUTH.md)، [الأمان](docs/SECURITY.md)، [النقل الكامل](MIGRATION.md)، و[القياسات](docs/PERFORMANCE.md).

المصدر القديم محفوظ في legacy/ للاسترجاع والتحقق، ولا يُخدم للزوار. وثائق البنية السابقة في docs/archive تاريخية وملغاة بالإعداد الحالي. تصدير البيانات القديمة والتحقق من ملكيتها لم يحدثا بعد؛ لا تدّع اكتمال نقلهما.
