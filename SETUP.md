<div dir="rtl">

# تشغيل الموقع ولوحة التحكم

الموقع بيشتغل لحاله من غير قاعدة بيانات. القاعدة بتحتاجها بس عشان تقدر تعدّل من لوحة التحكم.

## 1. الكود على GitHub

الكود كله موجود في الـ repo اسمه `portfolio`. عشان تعدّل عليه من جهازك:

</div>

```bash
git clone https://github.com/omarShujaeih/portfolio.git
cd portfolio
npm install
npm run dev
```

<div dir="rtl">

## 2. اربط Netlify بالـ repo

1. افتح مشروع `omarshujaeih` في Netlify.
2. من إعدادات المشروع افتح **Build & deploy**، واكبس **Link repository**، واختار `portfolio`.
3. ما تغيّر إعدادات الـ build، الملف `netlify.toml` فيه كل إشي.

من هون وطالع، أي `git push` بيحدّث الموقع لحاله، والرابط بيضل نفسه.

## 3. جهّز Supabase

1. اعمل مشروع جديد على supabase.com.
2. من **Authentication** ثم **Users** اكبس **Add user**. حط إيميلك وكلمة سر قوية، وفعّل **Auto Confirm User**.
3. افتح الملف `supabase/schema.sql` وتأكد إن الإيميل بأوله هو نفس إيميل الدخول.
4. من **SQL Editor** افتح query جديد، الصق محتوى الملف كامل، واكبس **Run**. لازم يطلع لك: `Ready. You can sign in to the dashboard now.`
5. من إعدادات **Authentication** سكّر تسجيل المستخدمين الجداد (Allow new users to sign up). حتى لو ضل مفتوح، ما حدا غيرك بيقدر يعدّل.

## 4. اربط الموقع بالقاعدة

1. من إعدادات Supabase انسخ **Project URL** و **Publishable key**.
2. في Netlify، من **Environment variables**، ضيف:

</div>

| Key | Value |
|---|---|
| `VITE_SUPABASE_URL` | Project URL |
| `VITE_SUPABASE_ANON_KEY` | Publishable key |

<div dir="rtl">

3. من **Deploys** اكبس **Trigger deploy**.

**انتبه:** استعمل الـ Publishable key بس. المفتاح السري (secret أو `service_role`) ما بينحط هون أبدًا، لأنه بيفتح القاعدة لأي حدا.

## 5. استعمل اللوحة

افتح رابط موقعك وضيف على آخره `/admin/` وسجّل دخول.

- **مشروع جديد:** Projects ثم Add project، وارفع screenshot للكمبيوتر وواحد للموبايل. إطار اللابتوب والتلفون بينضافوا لحالهم.
- **النجمة:** المشروع اللي عليه نجمة بيطلع كرت كبير في Selected work، والباقي تحت Also built.
- **الأسهم:** بتغيّر الترتيب.
- **Preview:** بتشوف التعديل قبل ما ينحفظ.
- **Save changes:** بيطلع على الموقع فورًا، بدون deploy.

معاينة الرابط لما تبعته على واتساب أو LinkedIn، ونتائج Google، بياخدوا المحتوى من آخر deploy. إذا غيّرت اسمك أو التعريف، اعمل **Trigger deploy** مرة.

مشاريع Supabase المجانية ممكن تتوقف إذا ضلت فترة بدون استعمال. إذا صار هيك، الموقع بيضل شغال على محتوى آخر deploy، وبترجّع القاعدة من لوحة Supabase.

</div>
