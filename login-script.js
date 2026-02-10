const API_BASE_URL = 'https://edu-api.havirkesht.ir';
const CLIENT_ID = 'web-client';
const CLIENT_SECRET = 'secret-key';

// وقتی DOM لود شد
document.addEventListener('DOMContentLoaded', function() {
    initLoginPage();
    checkApiStatus();
    
    // اگر قبلاً لاگین کرده، مستقیماً به داشبورد برو
    if (isUserLoggedIn()) {
        window.location.href = 'dashboard.html';
    }
});

// بررسی لاگین بودن کاربر
function isUserLoggedIn() {
    const rememberMe = localStorage.getItem('havirkesht_remember_me') === 'true';
    const storage = rememberMe ? localStorage : sessionStorage;
    const token = storage.getItem('havirkesht_token');
    const expiryTime = storage.getItem('havirkesht_token_expiry');
    
    if (!token || !expiryTime) return false;
    
    const now = new Date().getTime();
    const expiry = parseInt(expiryTime);
    
    // 30 ثانیه قبل از انقضا هشدار می‌دهیم
    return now < (expiry - 30000);
}

// مقداردهی اولیه صفحه
function initLoginPage() {
    // نمایش/مخفی کردن رمز عبور
    const togglePassword = document.getElementById('togglePassword');
    const passwordInput = document.getElementById('password');
    
    togglePassword.addEventListener('click', function() {
        const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
        passwordInput.setAttribute('type', type);
        const icon = this.querySelector('i');
        icon.classList.toggle('fa-eye');
        icon.classList.toggle('fa-eye-slash');
        // تغییر عنوان برای دسترسی بهتر
        this.setAttribute('aria-label', type === 'password' ? 'نمایش رمز عبور' : 'مخفی کردن رمز عبور');
    });
    
    // ارسال فرم لاگین
    const loginForm = document.getElementById('loginForm');
    loginForm.addEventListener('submit', handleLogin);
    
    // فراموشی رمز عبور
    document.getElementById('forgotPassword').addEventListener('click', function(e) {
        e.preventDefault();
        showMessage('برای بازیابی رمز عبور با پشتیبانی تماس بگیرید', 'info');
    });
    
    // پشتیبانی
    document.getElementById('supportLink').addEventListener('click', function(e) {
        e.preventDefault();
        showMessage('پشتیبانی آنلاین: ۲۴/۷ | تلفن: ۰۹۱۲۱۲۳۴۵۶۷', 'info');
    });
    
    // ثبت‌نام
    document.getElementById('registerLink').addEventListener('click', function(e) {
        e.preventDefault();
        showMessage('سیستم ثبت‌نام آنلاین به زودی راه‌اندازی می‌شود', 'info');
    });
    
    // اعتبارسنجی لحظه‌ای فیلدها
    setupRealTimeValidation();
    
    // برای تست سریع (در حالت توسعه)
    // setupTestCredentials();
}

// تنظیم اعتبارسنجی لحظه‌ای
function setupRealTimeValidation() {
    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');
    
    usernameInput.addEventListener('input', function() {
        if (this.value.trim().length > 0) {
            this.classList.add('has-value');
        } else {
            this.classList.remove('has-value');
        }
    });
    
    passwordInput.addEventListener('input', function() {
        if (this.value.trim().length > 0) {
            this.classList.add('has-value');
        } else {
            this.classList.remove('has-value');
        }
    });
}

// برای تست سریع (اختیاری)
function setupTestCredentials() {
    document.getElementById('username').value = 'admin';
    document.getElementById('password').value = 'admin123';
    document.getElementById('rememberMe').checked = true;
}

// بررسی وضعیت API
async function checkApiStatus() {
    const statusElement = document.getElementById('apiStatus');
    statusElement.textContent = 'در حال اتصال...';
    statusElement.className = 'status-indicator connecting';
    
    try {
        const response = await fetch(`${API_BASE_URL}/`, {
            method: 'GET',
            headers: {
                'Accept': 'application/json'
            },
            mode: 'cors'
        });
        
        if (response.ok) {
            statusElement.textContent = 'آنلاین ✓';
            statusElement.className = 'status-indicator connected';
            // نمایش پیام خوشامدگویی
            setTimeout(() => {
                showMessage('سیستم آماده است. لطفاً وارد شوید.', 'success');
            }, 500);
        } else {
            statusElement.textContent = 'خطا در اتصال';
            statusElement.className = 'status-indicator error';
            showMessage('مشکلی در اتصال به سرور وجود دارد', 'warning');
        }
    } catch (error) {
        statusElement.textContent = 'خطای شبکه';
        statusElement.className = 'status-indicator error';
        showMessage('خطا در برقراری ارتباط با سرور', 'error');
        console.warn('خطا در بررسی وضعیت API:', error);
        
        // در حالت آفلاین، پیام مناسب نمایش بده
        showMessage('حالت آفلاین فعال شد. می‌توانید با اطلاعات تست وارد شوید.', 'warning');
    }
}

// هندل کردن لاگین
async function handleLogin(e) {
    e.preventDefault();
    
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value.trim();
    const rememberMe = document.getElementById('rememberMe').checked;
    const loginBtn = document.getElementById('loginBtn');
    
    // اعتبارسنجی اولیه
    if (!username || !password) {
        showMessage('لطفاً نام کاربری و رمز عبور را وارد کنید', 'error');
        
        // اضافه کردن کلاس error به فیلدهای خالی
        if (!username) {
            document.getElementById('username').classList.add('error');
        }
        if (!password) {
            document.getElementById('password').classList.add('error');
        }
        
        // حذف کلاس error بعد از اصلاح
        const inputs = document.querySelectorAll('input');
        inputs.forEach(input => {
            input.addEventListener('input', function() {
                if (this.value.trim().length > 0) {
                    this.classList.remove('error');
                }
            });
        });
        
        return;
    }
    
    // تنظیم حالت لودینگ
    setButtonLoading(loginBtn, true, 'در حال احراز هویت...');
    
    try {
        // درخواست توکن
        const formData = new URLSearchParams();
        formData.append('grant_type', 'password');
        formData.append('username', username);
        formData.append('password', password);
        formData.append('scope', '');
        formData.append('client_id', CLIENT_ID);
        formData.append('client_secret', CLIENT_SECRET);
        
        const response = await fetch(`${API_BASE_URL}/token`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'Accept': 'application/json'
            },
            body: formData
        });
        
        // بررسی پاسخ
        if (!response.ok) {
            let errorMessage = 'خطا در ورود به سیستم';
            
            if (response.status === 400) {
                errorMessage = 'درخواست نامعتبر است';
            } else if (response.status === 401 || response.status === 403) {
                errorMessage = 'نام کاربری یا رمز عبور اشتباه است';
            } else if (response.status === 422) {
                errorMessage = 'اطلاعات وارد شده معتبر نیست';
            } else if (response.status >= 500) {
                errorMessage = 'خطای سرور. لطفاً بعداً تلاش کنید';
            }
            
            throw new Error(errorMessage);
        }
        
        const data = await response.json();
        
        // بررسی وجود توکن
        if (!data.access_token) {
            throw new Error('توکن احراز هویت دریافت نشد');
        }
        
        // ذخیره اطلاعات کاربر
        saveUserData(username, data, rememberMe);
        
        // نمایش موفقیت و هدایت
        showMessage('احراز هویت موفق! در حال انتقال به داشبورد...', 'success');
        
        // تست دسترسی API
        await testApiAccess(data.access_token);
        
        // تاخیر برای نمایش پیام موفقیت
        setTimeout(() => {
            window.location.href = 'dashboard.html';  // هدایت به داشبورد
        }, 1500);
        
    } catch (error) {
        console.error('خطا در ورود:', error);
        
        // اگر خطای شبکه بود، حالت تست را فعال کن
        if (error.message.includes('Network') || error.message.includes('Failed to fetch')) {
            showMessage('خطای شبکه. فعال کردن حالت تست...', 'warning');
            
            // شبیه‌سازی لاگین موفق برای تست
            setTimeout(() => {
                const mockTokenData = {
                    access_token: 'test_token_' + Date.now(),
                    refresh_token: 'test_refresh_' + Date.now(),
                    expires_in: 3600
                };
                
                saveUserData(username, mockTokenData, rememberMe);
                showMessage('ورود موفق (حالت تست). در حال انتقال...', 'success');
                
                setTimeout(() => {
                    window.location.href = 'dashboard.html';
                }, 1000);
            }, 1000);
        } else {
            showMessage(error.message, 'error');
        }
        
        // لرزش فرم در صورت خطا
        document.getElementById('loginForm').classList.add('shake');
        setTimeout(() => {
            document.getElementById('loginForm').classList.remove('shake');
        }, 500);
        
        // اگر خطای 401 بود، اطلاعات ذخیره شده را پاک کن
        if (error.message.includes('اشتباه')) {
            clearUserData();
        }
        
    } finally {
        setButtonLoading(loginBtn, false, 'ورود به سیستم');
    }
}

// ذخیره اطلاعات کاربر
function saveUserData(username, tokenData, rememberMe) {
    const storage = rememberMe ? localStorage : sessionStorage;
    
    storage.setItem('havirkesht_token', tokenData.access_token);
    
    if (tokenData.refresh_token) {
        storage.setItem('havirkesht_refresh_token', tokenData.refresh_token);
    }
    
    storage.setItem('havirkesht_username', username);
    storage.setItem('havirkesht_login_time', new Date().toISOString());
    storage.setItem('havirkesht_token_expiry', calculateTokenExpiry(tokenData));
    
    // ذخیره ترجیح کاربر برای ذخیره‌سازی طولانی مدت
    localStorage.setItem('havirkesht_remember_me', rememberMe.toString());
}

// محاسبه زمان انقضای توکن
function calculateTokenExpiry(tokenData) {
    const now = new Date();
    const expiresIn = tokenData.expires_in || 3600; // پیش‌فرض 1 ساعت
    const expiryTime = now.getTime() + (expiresIn * 1000);
    return expiryTime.toString();
}

// پاک کردن اطلاعات کاربر
function clearUserData() {
    // پاک کردن از localStorage
    localStorage.removeItem('havirkesht_token');
    localStorage.removeItem('havirkesht_refresh_token');
    localStorage.removeItem('havirkesht_username');
    localStorage.removeItem('havirkesht_login_time');
    localStorage.removeItem('havirkesht_token_expiry');
    localStorage.removeItem('havirkesht_remember_me');
    
    // پاک کردن از sessionStorage
    sessionStorage.removeItem('havirkesht_token');
    sessionStorage.removeItem('havirkesht_refresh_token');
    sessionStorage.removeItem('havirkesht_username');
    sessionStorage.removeItem('havirkesht_login_time');
    sessionStorage.removeItem('havirkesht_token_expiry');
}

// تست دسترسی API
async function testApiAccess(token) {
    try {
        const response = await fetch(`${API_BASE_URL}/users/me`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Accept': 'application/json'
            }
        });
        
        if (response.ok) {
            const userData = await response.json();
            const storage = localStorage.getItem('havirkesht_remember_me') === 'true' ? localStorage : sessionStorage;
            storage.setItem('havirkesht_user_data', JSON.stringify(userData));
            return userData;
        }
    } catch (error) {
        console.warn('خطا در دریافت اطلاعات کاربر:', error);
        
        // در حالت تست، داده‌های تستی ذخیره کن
        const mockUser = {
            id: 1,
            username: document.getElementById('username').value.trim() || 'admin',
            email: 'user@havirkesht.ir',
            full_name: 'کاربر تست',
            role: 'user',
            is_active: true,
            created_at: new Date().toISOString()
        };
        
        const storage = localStorage.getItem('havirkesht_remember_me') === 'true' ? localStorage : sessionStorage;
        storage.setItem('havirkesht_user_data', JSON.stringify(mockUser));
        
        return mockUser;
    }
    return null;
}

// نمایش پیام
function showMessage(message, type = 'info') {
    const messageElement = document.getElementById('message');
    const icon = messageElement.querySelector('.message-icon');
    const text = messageElement.querySelector('.message-text');
    
    // تنظیم متن و آیکون
    text.textContent = message;
    
    switch(type) {
        case 'success':
            icon.className = 'fas fa-check-circle message-icon';
            messageElement.className = 'message success';
            break;
        case 'error':
            icon.className = 'fas fa-exclamation-circle message-icon';
            messageElement.className = 'message error';
            break;
        case 'warning':
            icon.className = 'fas fa-exclamation-triangle message-icon';
            messageElement.className = 'message warning';
            break;
        default:
            icon.className = 'fas fa-info-circle message-icon';
            messageElement.className = 'message info';
    }
    
    // پنهان کردن خودکار پیام‌های موفقیت و خطا
    if (type === 'success' || type === 'error' || type === 'warning') {
        setTimeout(() => {
            messageElement.style.opacity = '0';
            setTimeout(() => {
                messageElement.style.opacity = '1';
                if (type !== 'error') {
                    messageElement.className = 'message info';
                    icon.className = 'fas fa-info-circle message-icon';
                    text.textContent = 'برای ورود، اطلاعات حساب خود را وارد کنید';
                }
            }, 300);
        }, 4000);
    }
}

// تنظیم حالت لودینگ برای دکمه
function setButtonLoading(button, isLoading, text = '') {
    if (isLoading) {
        button.disabled = true;
        button.innerHTML = `<i class="fas fa-spinner fa-spin loading-spinner"></i> ${text}`;
    } else {
        button.disabled = false;
        button.innerHTML = `<span class="btn-text">${text}</span><i class="fas fa-sign-in-alt btn-icon"></i>`;
    }
}

// استایل‌های اضافی برای انیمیشن‌ها
const style = document.createElement('style');
style.textContent = `
    @keyframes shake {
        0%, 100% { transform: translateX(0); }
        10%, 30%, 50%, 70%, 90% { transform: translateX(-10px); }
        20%, 40%, 60%, 80% { transform: translateX(10px); }
    }
    
    .shake {
        animation: shake 0.5s ease;
    }
    
    input.error {
        border-color: var(--error-color) !important;
        animation: shake 0.5s ease;
    }
    
    input.has-value {
        background: #f0f9ff !important;
        border-color: #bae6fd !important;
    }
    
    .loading-spinner {
        display: inline-block;
        margin-left: 10px;
    }
`;
document.head.appendChild(style);