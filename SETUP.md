<div dir="rtl">

# لوحة التحكم

الموقع مربوط بـ GitHub، فأي `git push` على `main` بيحدّثه لحاله. المحتوى والصور اللي بتحفظها من اللوحة بينحفظوا عند Netlify، وما بتحتاج أي خدمة ثانية.

## كلمة السر

1. في Netlify افتح مشروع `omarshujaeih`، ثم **Project configuration**، ثم **Environment variables**.
2. ضيف متغير اسمه `ADMIN_PASSWORD`، وحط كلمة سر من 10 خانات أو أكثر.
3. من **Deploys** اكبس **Trigger deploy**.

لتغيير كلمة السر عدّل المتغير واعمل **Trigger deploy**. كل الأجهزة المسجّلة بتطلع لحالها.

## استعمال اللوحة

افتح رابط موقعك وضيف على آخره `/admin/`.

- **مشروع جديد:** Projects ثم Add project، وارفع screenshot للكمبيوتر وواحد للموبايل. إطار اللابتوب والتلفون بينضافوا لحالهم.
- **النجمة:** المشروع اللي عليه نجمة بيطلع كرت كبير في Selected work، والباقي تحت Also built.
- **الأسهم:** بتغيّر الترتيب.
- **Preview:** بتشوف التعديل قبل ما ينحفظ.
- **Save changes:** بيطلع على الموقع فورًا، بدون deploy.

معاينة الرابط لما تبعته على واتساب أو LinkedIn، ونتائج Google، بياخدوا المحتوى من آخر deploy. إذا غيّرت اسمك أو التعريف، اعمل **Trigger deploy** مرة.

بعد 8 محاولات غلط بكلمة السر، الدخول بيوقف 15 دقيقة.

## التعديل على الكود

</div>

```bash
git clone https://github.com/omarShujaeih/portfolio.git
cd portfolio
npm install
npm run dev
```
