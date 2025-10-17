# 🚀 دليل النشر على Railway

## المتطلبات الأساسية
- حساب على [Railway.app](https://railway.app)
- حساب GitHub (اختياري لكن مُوصى به)

---

## 📦 الخطوة 1: تحضير المشروع

### خيار أ: استخدام GitHub (مُوصى به)

1. **إنشاء مستودع GitHub:**
   - روح على [GitHub](https://github.com) وأنشئ مستودع جديد
   - اسميه مثلاً: `inventory-system`

2. **رفع الكود على GitHub:**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/inventory-system.git
   git push -u origin main
   ```

### خيار ب: رفع مباشر (بدون GitHub)

1. نزّل المشروع كملف ZIP من Replit
2. استخدم Railway CLI (سنشرحه في الخطوة 3)

---

## 🚂 الخطوة 2: إنشاء مشروع على Railway

1. **سجل دخول على Railway:**
   - روح على [railway.app](https://railway.app)
   - اضغط "Login" واستخدم GitHub

2. **إنشاء مشروع جديد:**
   - اضغط "+ New Project"
   - اختر "Deploy from GitHub repo" (إذا استخدمت GitHub)
   - أو اختر "Empty Project" (للرفع المباشر)

3. **ربط المستودع:**
   - اختر المستودع `inventory-system`
   - Railway راح يبدأ بناء المشروع تلقائياً

---

## 🗄️ الخطوة 3: إضافة قاعدة البيانات

1. **من داخل المشروع:**
   - اضغط "+ New"
   - اختر "Database"
   - اختر "Add PostgreSQL"

2. **Railway راح يضيف متغير DATABASE_URL تلقائياً** ✅

---

## ⚙️ الخطوة 4: ضبط المتغيرات البيئية

1. **اضغط على الـ Service الرئيسي** (مو الـ Database)

2. **روح لتبويب "Variables"**

3. **أضف المتغيرات التالية:**
   ```
   SESSION_SECRET=اختر-نص-عشوائي-طويل-وآمن-هنا
   NODE_ENV=production
   ```

4. **لا تحتاج لإضافة DATABASE_URL** - Railway راح يضيفها تلقائياً

---

## 🔗 الخطوة 5: تشغيل Migration للـ Database

بعد النشر، لازم تشغل database migration:

1. **من Railway Console:**
   - اضغط على Service
   - اختر "Settings" 
   - شغّل الأمر التالي من Railway CLI:
   ```bash
   railway run npm run db:push
   ```

   أو اضيف Build Command في Settings:
   ```
   npm install && npm run db:push && npm run build
   ```

---

## 🌐 الخطوة 6: الحصول على رابط التطبيق

1. **Railway راح يوفر لك رابط تلقائي** مثل:
   ```
   https://inventory-system-production.up.railway.app
   ```

2. **أو يمكنك إضافة دومين خاص:**
   - من Settings → Domains
   - اضغط "Generate Domain" أو أضف دومينك الخاص

---

## 👥 بيانات الدخول الافتراضية

بعد النشر، يمكنك الدخول باستخدام:

**صاحب المشروع:**
- اسم المستخدم: `Leo`
- كلمة المرور: `Leo2025`

**العامل:**
- اسم المستخدم: `zainab`
- كلمة المرور: `zainab123`

---

## 🔧 استكشاف الأخطاء

### المشكلة: التطبيق لا يعمل
**الحل:**
- تحقق من Logs في Railway
- تأكد من أن DATABASE_URL موجود
- تأكد من تشغيل `db:push`

### المشكلة: Database Connection Error
**الحل:**
- تأكد من إضافة PostgreSQL database
- تأكد من أن الـ service مربوط مع الـ database

### المشكلة: Build Failed
**الحل:**
- تحقق من Build Logs
- تأكد من أن جميع الملفات موجودة

---

## 💰 التكلفة

**الخطة المجانية:**
- $5 رصيد شهرياً مجاني
- يكفي لتطبيق صغير/متوسط
- بعد نفاد الرصيد، راح تحتاج تضيف بطاقة دفع

**نصيحة:** راقب استهلاكك من Dashboard → Usage

---

## 📱 التحديثات المستقبلية

كل ما تسوي Push جديد على GitHub، Railway راح يعيد النشر تلقائياً! 🎉

---

## ✅ تم بنجاح!

الآن تطبيقك شغال على الإنترنت 24/7 ويمكن لأي شخص الوصول له! 🚀
