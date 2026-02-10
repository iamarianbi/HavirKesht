# 📊 پروژه پایانی درس برنامه‌نویسی وب  
**سیستم مدیریت هوشمند کشاورزی هاویرکشت**  
*دانشگاه لرستان - نیمسال اول ۱۴۰۴*
به نام خداوند جان و خرد  
این پروژه به عنوان **پروژه پایانی درس برنامه‌نویسی وب** در دانشگاه لرستان طراحی و پیاده‌سازی شده است. هدف اصلی این پروژه، ایجاد یک **سیستم مدیریت یکپارچه کشاورزی** است که به کشاورزان دارای کشت قراردادی در زمینه چغندر قند خدمت‌رسانی می‌کند.

# 🔍 **مرحله ۱: بررسی و مستندسازی API‌های سمت سرور**

## 📋 **هدف مرحله**
آشنایی کامل با **سرویس‌های سمت سرور** و **مکانیزم ارتباط Frontend با Backend** از طریق بررسی جامع API‌های موجود در محیط Swagger.

## 🛠 **ابزارهای مورد استفاده**
1. **Swagger UI**: محیط تعاملی مستندات API
2. **Postman**: تست endpoint‌های مختلف
3. **مرورگر Chrome**: بررسی Network Requests
4. **Excel/Google Sheets**: مستندسازی نتایج

## 📊 **فرآیند انجام کار**

### **گام ۱: دسترسی به محیط Swagger**
- آدرس API: `https://edu-api.havirkesht.ir/docs`
- احراز هویت اولیه با کلیک روی **"Authorize"**
- وارد کردن توکن دسترسی

### **گام ۲: بررسی دسته‌بندی API‌ها**
API‌ها در گروه‌های زیر دسته‌بندی شدند:

| گروه API | تعداد Endpoint | توضیحات |
|----------|----------------|----------|
| **Authentication** | ۳ | مدیریت احراز هویت و توکن |
| **Users** | ۵ | مدیریت کاربران سیستم |
| **Farmers** | ۵ | مدیریت اطلاعات کشاورزان |
| **Provinces** | ۳ | مدیریت استان‌ها |
| **Cities** | ۳ | مدیریت شهرستان‌ها |
| **Villages** | ۳ | مدیریت روستاها |

### **گام ۳: تست هر Endpoint به صورت جداگانه**

#### **مثال: تست API کشاورزان**
```http
GET /farmer/
Authorization: Bearer {token}
Params: page=1, size=10, search=علی
```

**مراحل تست:**
1. انتخاب endpoint در Swagger
2. وارد کردن پارامترهای مورد نیاز
3. اجرای درخواست (Execute)
4. بررسی Response Code و داده‌های بازگشتی
5. تست حالات خطا (Error Cases)

### **گام ۴: مستندسازی کامل API‌ها**

## 📑 **جدول مستندات API‌ها**

### **۱. احراز هویت (Authentication)**

| نام API | متد | آدرس | ورودی | خروجی | وضعیت |
|---------|------|-------|--------|---------|--------|
| **دریافت توکن** | POST | `/token` | `username`, `password`, `grant_type` | `access_token`, `refresh_token`, `expires_in` | ✅ فعال |
| **تمدید توکن** | POST | `/refresh-token` | `refresh_token` | `access_token`, `refresh_token` | ✅ فعال |
| **خروج از سیستم** | POST | `/logout` | `access_token` | پیام موفقیت | ✅ فعال |

### **۲. کاربران (Users)**

| نام API | متد | آدرس | ورودی | خروجی | وضعیت |
|---------|------|-------|--------|---------|--------|
| **اطلاعات کاربر جاری** | GET | `/users/me` | توکن در Header | اطلاعات کاربر | ✅ فعال |
| **لیست کاربران** | GET | `/users/` | `page`, `size`, `search` | لیست کاربران + Pagination | ✅ فعال |
| **ایجاد کاربر (ادمین)** | POST | `/users/admin/` | داده‌های کاربر جدید | کاربر ایجاد شده | ✅ فعال |
| **حذف کاربر** | DELETE | `/users/{user_id}` | `user_id` در URL | پیام موفقیت | ✅ فعال |

### **۳. کشاورزان (Farmers)**

| نام API | متد | آدرس | ورودی | خروجی | وضعیت |
|---------|------|-------|--------|---------|--------|
| **لیست کشاورزان** | GET | `/farmer/` | `page`, `size`, `search`, `sort_by` | لیست کشاورزان + Pagination | ✅ فعال |
| **مشاهده کشاورز** | GET | `/farmer/{national_id}` | `national_id` در URL | اطلاعات کامل کشاورز | ✅ فعال |
| **ایجاد کشاورز** | POST | `/farmer/` | داده‌های کشاورز جدید | کشاورز ایجاد شده | ✅ فعال |
| **به‌روزرسانی کشاورز** | PUT | `/farmer/{national_id}` | `national_id` + داده‌های جدید | کشاورز به‌روز شده | ✅ فعال |
| **حذف کشاورز** | DELETE | `/farmer/{national_id}` | `national_id` در URL | پیام موفقیت | ✅ فعال |

### **۴. استان‌ها (Provinces)**

| نام API | متد | آدرس | ورودی | خروجی | وضعیت |
|---------|------|-------|--------|---------|--------|
| **لیست استان‌ها** | GET | `/province/` | `page`, `size`, `search` | لیست استان‌ها | ✅ فعال |
| **ایجاد استان** | POST | `/province/` | `name` (نام استان) | استان ایجاد شده | ✅ فعال |
| **حذف استان** | DELETE | `/province/{name}` | `name` در URL | پیام موفقیت | ✅ فعال |

### **۵. شهرستان‌ها (Cities)**

| نام API | متد | آدرس | ورودی | خروجی | وضعیت |
|---------|------|-------|--------|---------|--------|
| **لیست شهرستان‌ها** | GET | `/city/` | `page`, `size`, `search`, `province_id` | لیست شهرستان‌ها | ✅ فعال |
| **ایجاد شهرستان** | POST | `/city/` | `name`, `province_id` | شهرستان ایجاد شده | ✅ فعال |
| **حذف شهرستان** | DELETE | `/city/{name}` | `name` در URL | پیام موفقیت | ✅ فعال |

### **۶. روستاها (Villages)**

| نام API | متد | آدرس | ورودی | خروجی | وضعیت |
|---------|------|-------|--------|---------|--------|
| **لیست روستاها** | GET | `/village/` | `page`, `size`, `search`, `city_id` | لیست روستاها | ✅ فعال |
| **ایجاد روستا** | POST | `/village/` | `name`, `city_id` | روستا ایجاد شده | ✅ فعال |
| **حذف روستا** | DELETE | `/village/{name}` | `name` در URL | پیام موفقیت | ✅ فعال |

## 🔬 **تست‌های انجام شده**

### **۱. تست Positive (موفقیت‌آمیز)**
- ✅ دریافت توکن با کاربری معتبر
- ✅ دریافت لیست کشاورزان با Pagination
- ✅ فیلتر کردن بر اساس جستجو
- ✅ ایجاد رکورد جدید
- ✅ به‌روزرسانی اطلاعات موجود

### **۲. تست Negative (خطاها)**
- ❌ دریافت توکن با کاربری نامعتبر (401 Unauthorized)
- ❌ دسترسی بدون توکن (403 Forbidden)
- ❌ ایجاد رکورد تکراری (409 Conflict)
- ❌ حذف رکورد مرتبط با داده‌های دیگر (400 Bad Request)
- ❌ پارامترهای نامعتبر (422 Unprocessable Entity)

### **۳. تست Edge Cases**
- 📊 Pagination با مقادیر حدی (صفحه ۰، سایز ۱۰۰۰)
- 🔍 جستجوی رشته‌های خاص (علائم ویژه، فارسی/انگلیسی)
- ⏱ تست Performance با درخواست‌های متعدد
- 🔒 تست امنیتی (XSS Injection Attempts)

## 📝 **یافته‌های مهم**

### **الگوی پاسخ‌ها (Response Pattern)**
```json
{
  "items": [...],
  "total": 150,
  "page": 1,
  "size": 10,
  "pages": 15
}
```

### **کدهای وضعیت رایج**
- `200 OK`: عملیات موفق
- `201 Created`: ایجاد موفق
- `204 No Content`: حذف موفق
- `400 Bad Request`: درخواست نامعتبر
- `401 Unauthorized`: عدم احراز هویت
- `403 Forbidden`: عدم دسترسی
- `404 Not Found`: منبع یافت نشد
- `422 Unprocessable Entity`: اعتبارسنجی ناموفق
<img width="1493" height="807" alt="1" src="https://github.com/user-attachments/assets/832c833d-fa9d-4303-baad-9e9d4db59770" />


# 🔍 **مرحله ۲: تحلیل صفحات Frontend و ارتباط با API**

## 🎯 **هدف مرحله**
شناسایی کامل **ارتباط بین صفحات Frontend و API‌های Backend** و تسلط بر ابزارهای **دیباگ و مانیتورینگ** مرورگر برای درک عمیق جریان داده‌ها.



| صفحه | آدرس | نقش | API‌های مرتبط |
|------|-------|------|---------------|
| **صفحه لاگین** | `login.html` | ورود کاربر | `/token` |
| **داشبورد اصلی** | `dashboard.html` | نمایش آمار و گزارشات | `/users/me`, `/farmer/`, `/province/`, `/city/`, `/village/` |
| **مدیریت کشاورزان** | بخشی از dashboard | CRUD کشاورزان | `/farmer/` (همه متدها) |
| **مدیریت استان‌ها** | بخشی از dashboard | CRUD استان‌ها | `/province/` |
| **مدیریت شهرستان‌ها** | بخشی از dashboard | CRUD شهرستان‌ها | `/city/` |
| **مدیریت روستاها** | بخشی از dashboard | CRUD روستاها | `/village/` |
| **مدیریت کاربران** | بخشی از dashboard | CRUD کاربران | `/users/` |


## 📊 **جدول کامل ارتباط صفحات با API**

| صفحه | بخش | عملیات | API | متد | پارامترها |
|------|------|---------|------|------|-----------|
| **لاگین** | فرم ورود | احراز هویت | `/token` | POST | username, password |
| **داشبورد** | کارت آمار | آمار کشاورزان | `/farmer/` | GET | page=1, size=1 |
| **داشبورد** | کارت آمار | آمار استان‌ها | `/province/` | GET | page=1, size=1 |
| **داشبورد** | نمودار | - | (Mock Data) | - | - |
| **کشاورزان** | لیست | نمایش لیست | `/farmer/` | GET | page, size, search, sort |
| **کشاورزان** | فرم | ایجاد جدید | `/farmer/` | POST | farmer data |
| **کشاورزان** | فرم | ویرایش | `/farmer/{id}` | PUT | updated data |
| **کشاورزان** | دکمه | حذف | `/farmer/{id}` | DELETE | - |
| **استان‌ها** | لیست | نمایش | `/province/` | GET | page, size, search |
| **استان‌ها** | فرم | ایجاد | `/province/` | POST | province name |
| **استان‌ها** | دکمه | حذف | `/province/{name}` | DELETE | - |
| **کاربران** | لیست | نمایش | `/users/` | GET | page, size, search |
| **کاربران** | فرم | ایجاد | `/users/admin/` | POST | user data |
<img width="704" height="347" alt="2" src="https://github.com/user-attachments/assets/6c5e27af-b87a-489f-8230-9ff09a028e9c" />




# **مرحله سوم: پیاده سازی پروژه**

### Frontend
- **HTML5 & CSS3** - ساختار و طراحی صفحات
- **JavaScript (ES6+)** - منطق سمت کلاینت
- **Chart.js** - نمودارهای تعاملی
- **Font Awesome** - آیکون‌ها
- **Responsive Design** 
### طراحی و UX
- **Dark/Light Theme** - پشتیبانی از دو تم رنگی
- **Single Page Application** - تجربه کاربری روان
- **Material Design Principles** - اصول طراحی متریال
- **RTL Support** - پشتیبانی کامل از فارسی

## 📱 صفحات اصلی سیستم

### 1. صفحه ورود (Login)
- فرم احراز هویت امن
- قابلیت "مرا به خاطر بسپار"
- نمایش وضعیت اتصال API
- مدیریت خطاهای ورود

### 2. داشبورد اصلی (Dashboard)
- کارت‌های آماری (کشاورزان، استان‌ها، شهرستان‌ها، روستاها)
- نمودارهای تعاملی
- آخرین فعالیت‌ها
- جدول کشاورزان جدید

### 3. مدیریت کشاورزان
- ایجاد، مشاهده، ویرایش و حذف کشاورزان
- جستجوی پیشرفته
- صفحه‌بندی (Pagination)
- اعتبارسنجی فرم‌ها

### 4. مدیریت جغرافیایی
- استان‌ها
- شهرستان‌ها  
- روستاها
- سلسله مراتب کامل

### 5. مدیریت کاربران
- مدیریت دسترسی‌ها
- ایجاد و حذف کاربران
- تغییر نقش‌ها

## 🔧 ویژگی‌های کلیدی

### امنیت
- احراز هویت JWT
- تمدید خودکار توکن
- مدیریت نشست‌ها
- اعتبارسنجی سمت کلاینت و سرور

### کاربرپسندی
- طراحی واکنش‌گرا (موبایل، تبلت، دسکتاپ)
- بارگذاری سریع صفحات
- پیغام‌های تعاملی
- منوهای کشویی پیشرفته

### قابلیت‌ها
- جستجوی لحظه‌ای
- صفحه‌بندی داده‌ها
- مرتب‌سازی جداول
- فیلترهای پیشرفته
- خروجی‌های مختلف

## 🚀 ساختار پروژه

```
havirkesht-project/
├── login.html              # صفحه ورود
├── dashboard.html          # صفحه اصلی (SPA)
├── login-style.css        # استایل‌های صفحه ورود
├── dashboard-style.css    # استایل‌های داشبورد
├── login-script.js        # منطق صفحه ورود
└── dashboard-script.js    # منطق اصلی برنامه
```

## 📊 API Integration
پروژه با API سرور آموزشی دانشگاه ارتباط کامل دارد و از طریق endpointهای RESTful داده‌ها را دریافت و ارسال می‌کند.

## 🎨 طراحی
- پالت رنگی سبز (نماد کشاورزی)
- فونت فارسی Vazirmatn
- انیمیشن‌های ملایم
- سایه‌های طبیعی
- کنتراست مناسب

## 📱 Responsive Design
- کاملاً واکنش‌گرا برای تمام دستگاه‌ها
- منوی موبایل بهینه‌شده
- جداول قابل اسکرول افقی در موبایل
- تنظیمات فونت برای سایزهای مختلف
<img width="1898" height="947" alt="3" src="https://github.com/user-attachments/assets/0599adbd-1872-43d0-9a27-ad8009e11a53" />
<img width="1898" height="936" alt="3,1" src="https://github.com/user-attachments/assets/7fba6afc-8d03-4524-9200-01f00a7a0129" />
<img width="1906" height="945" alt="3,2" src="https://github.com/user-attachments/assets/fe57a648-63d3-451c-a74a-b78360d85c8a" />

# 🚨 مرحله ۴: مدیریت خطاها با پیغام‌های مناسب به کاربر

## 📖 مقدمه
در این مرحله، **سیستم مدیریت خطای جامع** پیاده‌سازی شد که به کاربران در مواجهه با خطاهای مختلف، **پیغام‌های مناسب و کاربرپسند** نمایش می‌دهد. برخلاف پیشنهاد پروژه که استفاده از کتابخانه **SweetAlert** بود، من تصمیم گرفتم یک **سیستم مدیریت خطای اختصاصی و سبک** با **JavaScript خالص** پیاده‌سازی کنم.

## 🎯 دلایل عدم استفاده از SweetAlert

### ۱. **سادگی و کنترل بیشتر**
- نیاز به افزودن کتابخانه خارجی نداشتیم
- کنترل کامل روی استایل و رفتار پیغام‌ها
- کاهش حجم فایل‌های پروژه

### ۲. **تناسب با طراحی سیستم**
- هماهنگی کامل با تم تیره/روشن پروژه
- انیمیشن‌های متناسب با دیگر المان‌ها
- طراحی RTL بهینه برای فارسی

### ۳. **بهینه‌سازی عملکرد**
- عدم وابستگی به کتابخانه‌های خارجی
- بارگذاری سریع‌تر
- حذف overhead کتابخانه

## 🛠 سیستم مدیریت خطای پیاده‌سازی شده

### **کلاس `Utils` - مدیریت مرکزی**
در فایل `dashboard-script.js`، کلاسی به نام `Utils` ایجاد کردم که تمام امکانات مدیریت پیغام‌ها را ارائه می‌دهد:

```javascript
class Utils {
    static showToast(message, type = 'info') {
        let toastContainer = document.getElementById('toastContainer');
        if (!toastContainer) {
            toastContainer = document.createElement('div');
            toastContainer.id = 'toastContainer';
            document.body.appendChild(toastContainer);
        }
        
        const toastId = 'toast-' + Date.now();
        
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.id = toastId;
        toast.innerHTML = `
            <i class="fas fa-${this.getToastIcon(type)} toast-icon"></i>
            <span class="toast-message">${message}</span>
        `;
        
        toastContainer.appendChild(toast);
        
        setTimeout(() => {
            toast.classList.add('show');
        }, 10);
        
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => {
                if (toast.parentNode) {
                    toast.remove();
                }
            }, 300);
        }, 5000);
    }

    static getToastIcon(type) {
        switch(type) {
            case 'success': return 'check-circle';
            case 'error': return 'exclamation-circle';
            case 'warning': return 'exclamation-triangle';
            default: return 'info-circle';
        }
    }
}
```

### **توابع کمکی برای modal‌ها**
```javascript
static async confirm(message) {
    return new Promise((resolve) => {
        const modal = document.getElementById('mainModal');
        // پیاده‌سازی modal تأیید/لغو
    });
}

static async showModal(title, content, buttons = []) {
    return new Promise((resolve) => {
        const modal = document.getElementById('mainModal');
        // پیاده‌سازی modal عمومی
    });
}
```

## 🎨 طراحی پیغام‌ها (Toast System)

### **انواع پیغام‌ها (Message Types)**
| نوع | رنگ | آیکون | کاربرد |
|-----|-----|-------|--------|
| **success** | سبز | ✓ | عملیات موفق |
| **error** | قرمز | ❗ | خطاهای بحرانی |
| **warning** | نارنجی | ⚠ | هشدارها |
| **info** | آبی | ℹ | اطلاعات عمومی |


### **نمونه : نمایش خطای شبکه**
```javascript
try {
    const response = await this.authManager.fetchWithAuth('/farmer/');
    // پردازش پاسخ موفق
} catch (error) {
    if (error.message.includes('Network') || error.message.includes('Failed to fetch')) {
        Utils.showToast('خطا در اتصال به سرور. لطفاً اینترنت خود را بررسی کنید.', 'error');
    } else {
        Utils.showToast('خطا در دریافت اطلاعات کشاورزان', 'error');
    }
}
```
# 🌐 مرحله 5: دامنه و اتصال به Cloudflare

## وضعیت دامنه
- **دامنه اصلی**: `appmfshost.ir` (از قبل داشتم)
- **پروژه**: `havirkesht.appmfshost.ir`
- **تصمیم**: استفاده از دامنه موجود به جای خرید جدید

## مراحل کار

### 1. ثبت‌نام در Cloudflare
- حساب رایگان ایجاد کردم
- دامنه `appmfshost.ir` را اضافه کردم

### 2. تغییر DNS
- Nameservers دامنه را به Cloudflare تغییر دادم:
  ```
  edna.ns.cloudflare.com
  patryk.ns.cloudflare.com
  ```
  <img width="1253" height="429" alt="5" src="https://github.com/user-attachments/assets/bc2d028c-079d-4d19-b76e-44c5fe8124be" />

  # 🖥️ مرحله 6: راه‌اندازی سرور در لیارا

## انتخاب سرور
- **پلتفرم**: لیارا (liara.ir)
- **دلیل انتخاب**: سادگی، پشتیبانی فارسی، قیمت مناسب
- **پلن**: سرور ابری پایه

## مشخصات سرور
- **حافظه**: 0.5GB RAM
- **پردازنده**: 0.5 Core
- **فضای ذخیره‌سازی**: 5GB 


## مراحل راه‌اندازی

### 1. ثبت‌نام و خرید سرور
- ایجاد حساب در لیارا
- انتخاب پلن مناسب

### 2. تنظیم اولیه سرور
- نصب آپدیت‌های امنیتی
- ایجاد کاربر جدید
- تنظیم فایروال
- نصب نرم‌افزارهای پایه

### 3. پیکربندی شبکه
- تنظیم DNS Records در Cloudflare
- اشاره به IP سرور لیارا
- باز کردن پورت‌های لازم (80, 443)

### 4. نصب محیط اجرا
- نصب Node.js (برای تست‌های آینده)
- نصب Git برای مدیریت کد
- تنظیم SSH برای اتصال امن

## اتصال به پروژه
- سرور لیارا با Cloudflare یکپارچه شد
- SSL از Cloudflare به سرور منتقل شد
- پروژه روی این سرور مستقر شد


## نتیجه
- سرور با موفقیت راه‌اندازی شد
- پروژه روی این سرور مستقر است
- دسترسی از طریق دامنه فراهم شد
- امنیت و پایداری تضمین شده
<img width="855" height="662" alt="6" src="https://github.com/user-attachments/assets/7911f396-b902-4bcc-a748-3ff4152ff3e8" />

# 📦 مرحله 7: آپلود پروژه روی GitHub

## مخزن پروژه
- **آدرس ریپو**: `https://github.com/[iamarianbi]/havirkesht-web`
- **Public Repository** برای نمایش عمومی

## مراحل آپلود

### 1. آماده‌سازی پروژه
```
git init
git add .
git commit -m "V1"
```

### 2. اتصال به GitHub
```
git remote add origin https://github.com/[iamarianbi]/havirkesht-web.git
```

### 3. آپلود کد
```
git branch -M main
git push -u origin main
```

## ساختار فایل‌ها در GitHub
```
havirkesht/
├── login.html
├── dashboard.html
├── login-style.css
├── dashboard-style.css
├── login-script.js
├── dashboard-script.js
└── README.md
```
<img width="912" height="441" alt="7" src="https://github.com/user-attachments/assets/140bc1be-fb25-497a-83c4-32bd6c6ef81d" />


# **ارتباط با من:**
```
Email: iamarianbi@outlook.com
```
