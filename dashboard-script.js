class AuthManager {
    constructor() {
        this.API_BASE_URL = 'https://edu-api.havirkesht.ir';
        this.tokenRefreshInterval = null;
    }

    getToken() {
        const rememberMe = localStorage.getItem('havirkesht_remember_me') === 'true';
        const storage = rememberMe ? localStorage : sessionStorage;
        return storage.getItem('havirkesht_token');
    }

    getRefreshToken() {
        const rememberMe = localStorage.getItem('havirkesht_remember_me') === 'true';
        const storage = rememberMe ? localStorage : sessionStorage;
        return storage.getItem('havirkesht_refresh_token');
    }

    isAuthenticated() {
        const token = this.getToken();
        if (!token) return false;

        const rememberMe = localStorage.getItem('havirkesht_remember_me') === 'true';
        const storage = rememberMe ? localStorage : sessionStorage;
        const expiryTime = storage.getItem('havirkesht_token_expiry');

        if (!expiryTime) return false;

        const now = new Date().getTime();
        const expiry = parseInt(expiryTime);

        return now < (expiry - 300000);
    }

    async fetchWithAuth(endpoint, options = {}) {
        const token = this.getToken();
        if (!token) {
            this.redirectToLogin();
            throw new Error('توکن احراز هویت وجود ندارد');
        }

        const defaultHeaders = {
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/json'
        };

        if ((options.method === 'POST' || options.method === 'PUT' || options.method === 'PATCH') && 
            !options.headers?.['Content-Type'] && options.body) {
            defaultHeaders['Content-Type'] = 'application/json';
        }

        const headers = {
            ...defaultHeaders,
            ...options.headers
        };

        const url = new URL(`${this.API_BASE_URL}${endpoint}`);
        
        if (endpoint === '/logout' || endpoint === '/refresh-token') {
            if (endpoint === '/logout') {
                url.searchParams.append('access_token', token);
            } else if (endpoint === '/refresh-token') {
                const refreshToken = this.getRefreshToken();
                if (refreshToken) {
                    url.searchParams.append('refresh_token', refreshToken);
                }
            }
        }

        console.log(`در حال ارسال درخواست به: ${url.toString()}`);
        console.log('روش:', options.method || 'GET');
        if (options.body) {
            console.log('بدنه درخواست:', options.body);
        }

        try {
            const response = await fetch(url.toString(), {
                ...options,
                headers
            });

            console.log(`پاسخ از ${endpoint}:`, response.status);

            if (response.status === 401) {
                console.log('توکن منقضی شده، تلاش برای تمدید...');
                try {
                    const newToken = await this.refreshToken();
                    if (newToken) {
                        headers['Authorization'] = `Bearer ${newToken}`;
                        return fetch(url.toString(), {
                            ...options,
                            headers
                        });
                    }
                } catch (refreshError) {
                    console.error('خطا در تمدید توکن:', refreshError);
                    this.logout();
                }
            }

            if (!response.ok) {
                let errorMessage = `خطای ${response.status}`;
                
                try {
                    const errorData = await response.json();
                    console.log('داده‌های خطا:', errorData);
                    if (errorData.detail) {
                        if (Array.isArray(errorData.detail)) {
                            errorMessage += ' - ' + errorData.detail.map(err => 
                                `${err.loc ? err.loc.join('.') + ': ' : ''}${err.msg}`
                            ).join(', ');
                        } else {
                            errorMessage += ' - ' + errorData.detail;
                        }
                    } else if (errorData.message) {
                        errorMessage += ' - ' + errorData.message;
                    }
                } catch {
                    const text = await response.text();
                    console.log('متن پاسخ خطا:', text);
                    if (text) {
                        errorMessage += ' - ' + text.substring(0, 100);
                    }
                }
                
                throw new Error(errorMessage);
            }

            if (response.status === 204) {
                return {};
            }

            if (response.status === 201) {
                const contentType = response.headers.get('content-type');
                if (contentType && contentType.includes('application/json')) {
                    return await response.json();
                }
                return {};
            }

            return await response.json();
            
        } catch (error) {
            console.error(`خطا در ارتباط با ${endpoint}:`, error);
            
            if (error.message.includes('Network') || error.message.includes('Failed to fetch')) {
                return this.getMockResponse(endpoint);
            }
            
            throw error;
        }
    }

    getMockResponse(endpoint) {
        console.log('حالت آفلاین فعال برای:', endpoint);
        
        if (endpoint.includes('/farmer/')) {
            return this.getMockFarmersResponse();
        } else if (endpoint.includes('/province/')) {
            return this.getMockProvincesResponse();
        } else if (endpoint.includes('/city/')) {
            return this.getMockCitiesResponse();
        } else if (endpoint.includes('/village/')) {
            return this.getMockVillagesResponse();
        } else if (endpoint.includes('/users/me')) {
            return this.getMockUserResponse();
        } else if (endpoint.includes('/users/')) {
            return this.getMockUsersResponse();
        }
        
        return {
            ok: true,
            status: 200,
            json: () => Promise.resolve({ message: 'حالت آفلاین فعال' })
        };
    }

    getMockUserResponse() {
        const username = localStorage.getItem('havirkesht_username') || sessionStorage.getItem('havirkesht_username') || 'کاربر';
        const mockUser = {
            id: 1,
            username: username,
            email: `${username}@havirkesht.ir`,
            fullname: username === 'admin' ? 'مدیر سیستم' : 'کاربر تست',
            role_id: username === 'admin' ? 1 : 2,
            disabled: false,
            phone_number: '09123456789',
            created_at: new Date().toISOString()
        };

        return {
            ok: true,
            json: () => Promise.resolve(mockUser),
            status: 200
        };
    }

    getMockUsersResponse() {
        const mockUsers = {
            items: [
                {
                    id: 1,
                    username: 'admin',
                    email: 'admin@havirkesht.ir',
                    fullname: 'مدیر سیستم',
                    role_id: 1,
                    disabled: false,
                    phone_number: '09123456789',
                    created_at: new Date().toISOString()
                },
                {
                    id: 2,
                    username: 'user1',
                    email: 'user1@havirkesht.ir',
                    fullname: 'کاربر تست ۱',
                    role_id: 2,
                    disabled: false,
                    phone_number: '09129876543',
                    created_at: new Date().toISOString()
                }
            ],
            total: 2,
            page: 1,
            size: 10,
            pages: 1
        };

        return {
            ok: true,
            json: () => Promise.resolve(mockUsers),
            status: 200
        };
    }

    getMockFarmersResponse() {
        const mockFarmers = {
            items: [
                {
                    id: 1,
                    full_name: 'علی محمدی',
                    national_id: '0012345678',
                    father_name: 'احمد',
                    phone_number: '09123456789',
                    province_name: 'تهران',
                    city_name: 'تهران',
                    village_name: 'شهرک غرب',
                    address: 'آدرس تست',
                    created_at: new Date().toISOString()
                },
                {
                    id: 2,
                    full_name: 'محمد رضایی',
                    national_id: '0023456789',
                    father_name: 'حسین',
                    phone_number: '09129876543',
                    province_name: 'اصفهان',
                    city_name: 'اصفهان',
                    village_name: 'جویباره',
                    address: 'آدرس تست ۲',
                    created_at: new Date(Date.now() - 86400000).toISOString()
                }
            ],
            total: 2,
            page: 1,
            size: 10,
            pages: 1
        };

        return {
            ok: true,
            json: () => Promise.resolve(mockFarmers),
            status: 200
        };
    }

    getMockProvincesResponse() {
        const mockProvinces = {
            items: [
                { id: 1, province: 'تهران', city_count: 5, created_at: new Date().toISOString() },
                { id: 2, province: 'اصفهان', city_count: 3, created_at: new Date().toISOString() },
                { id: 3, province: 'خراسان رضوی', city_count: 4, created_at: new Date().toISOString() }
            ],
            total: 3,
            page: 1,
            size: 10,
            pages: 1
        };

        return {
            ok: true,
            json: () => Promise.resolve(mockProvinces),
            status: 200
        };
    }

    getMockCitiesResponse() {
        const mockCities = {
            items: [
                { id: 1, city: 'تهران', province_name: 'تهران', village_count: 10, created_at: new Date().toISOString() },
                { id: 2, city: 'کرج', province_name: 'تهران', village_count: 8, created_at: new Date().toISOString() },
                { id: 3, city: 'اصفهان', province_name: 'اصفهان', village_count: 6, created_at: new Date().toISOString() }
            ],
            total: 3,
            page: 1,
            size: 10,
            pages: 1
        };

        return {
            ok: true,
            json: () => Promise.resolve(mockCities),
            status: 200
        };
    }

    getMockVillagesResponse() {
        const mockVillages = {
            items: [
                { id: 1, village: 'شهرک غرب', city_name: 'تهران', province_name: 'تهران', farmer_count: 5, created_at: new Date().toISOString() },
                { id: 2, village: 'نیاوران', city_name: 'تهران', province_name: 'تهران', farmer_count: 3, created_at: new Date().toISOString() },
                { id: 3, village: 'جویباره', city_name: 'اصفهان', province_name: 'اصفهان', farmer_count: 4, created_at: new Date().toISOString() }
            ],
            total: 3,
            page: 1,
            size: 10,
            pages: 1
        };

        return {
            ok: true,
            json: () => Promise.resolve(mockVillages),
            status: 200
        };
    }

    async getCurrentUser() {
        try {
            const rememberMe = localStorage.getItem('havirkesht_remember_me') === 'true';
            const storage = rememberMe ? localStorage : sessionStorage;
            const userData = storage.getItem('havirkesht_user_data');
            
            if (userData) {
                const user = JSON.parse(userData);
                console.log('کاربر از حافظه محلی:', user);
                return user;
            }

            const response = await this.fetchWithAuth('/users/me');
            if (response) {
                storage.setItem('havirkesht_user_data', JSON.stringify(response));
                console.log('کاربر از سرور:', response);
                return response;
            }
            
            console.warn('دریافت کاربر از سرور ناموفق بود');
            return null;
        } catch (error) {
            console.error('خطا در دریافت اطلاعات کاربر:', error);
            return null;
        }
    }

    redirectToLogin() {
        this.clearInvalidTokens();
        window.location.href = 'login.html';
    }

    clearInvalidTokens() {
        const token = this.getToken();
        if (token && token.startsWith('test_token_')) {
            const rememberMe = localStorage.getItem('havirkesht_remember_me') === 'true';
            const storage = rememberMe ? localStorage : sessionStorage;
            storage.removeItem('havirkesht_token');
        }
    }

    async logout() {
        const token = this.getToken();
        
        try {
            if (token && !token.startsWith('test_token_')) {
                await fetch(`${this.API_BASE_URL}/logout?access_token=${token}`, {
                    method: 'POST',
                    headers: {
                        'Accept': 'application/json'
                    }
                });
            }
        } catch (error) {
            console.warn('خطا در اطلاع به سرور برای خروج:', error);
        }

        this.clearAllUserData();
        this.stopTokenRefresh();
        window.location.href = 'login.html';
    }

    clearAllUserData() {
        localStorage.removeItem('havirkesht_token');
        localStorage.removeItem('havirkesht_refresh_token');
        localStorage.removeItem('havirkesht_username');
        localStorage.removeItem('havirkesht_login_time');
        localStorage.removeItem('havirkesht_token_expiry');
        localStorage.removeItem('havirkesht_remember_me');
        localStorage.removeItem('havirkesht_user_data');
        
        sessionStorage.clear();
    }

    startTokenRefresh() {
        const token = this.getToken();
        if (token && !token.startsWith('test_token_')) {
            this.tokenRefreshInterval = setInterval(async () => {
                try {
                    await this.refreshToken();
                    console.log('توکن با موفقیت تمدید شد');
                } catch (error) {
                    console.warn('خطا در تمدید خودکار توکن:', error);
                }
            }, 25 * 60 * 1000);
        }
    }

    stopTokenRefresh() {
        if (this.tokenRefreshInterval) {
            clearInterval(this.tokenRefreshInterval);
            this.tokenRefreshInterval = null;
        }
    }

    async refreshToken() {
        const rememberMe = localStorage.getItem('havirkesht_remember_me') === 'true';
        const storage = rememberMe ? localStorage : sessionStorage;
        const refreshToken = storage.getItem('havirkesht_refresh_token');

        if (!refreshToken) {
            throw new Error('توکن رفرش موجود نیست');
        }

        try {
            const response = await fetch(`${this.API_BASE_URL}/refresh-token?refresh_token=${refreshToken}`, {
                method: 'POST',
                headers: {
                    'Accept': 'application/json'
                }
            });

            if (!response.ok) {
                throw new Error('خطا در تمدید توکن');
            }

            const data = await response.json();
            
            storage.setItem('havirkesht_token', data.access_token);
            
            if (data.refresh_token) {
                storage.setItem('havirkesht_refresh_token', data.refresh_token);
            }
            
            storage.setItem('havirkesht_token_expiry', this.calculateTokenExpiry(data));
            
            return data.access_token;
        } catch (error) {
            console.error('خطا در تمدید توکن:', error);
            throw error;
        }
    }

    calculateTokenExpiry(tokenData) {
        const now = new Date();
        const expiresIn = tokenData.expires_in || 3600;
        const expiryTime = now.getTime() + (expiresIn * 1000);
        return expiryTime.toString();
    }
}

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

    static async confirm(message) {
        return new Promise((resolve) => {
            const modal = document.getElementById('mainModal');
            if (!modal) {
                resolve(false);
                return;
            }
            
            const modalTitle = document.getElementById('modalTitle');
            const modalBody = document.getElementById('modalBody');
            const modalFooter = document.getElementById('modalFooter');
            const modalClose = document.getElementById('modalClose');

            if (!modalTitle || !modalBody || !modalFooter || !modalClose) {
                resolve(false);
                return;
            }

            modalTitle.textContent = 'تأیید عملیات';
            modalBody.innerHTML = `
                <div class="text-center">
                    <i class="fas fa-question-circle fa-3x text-warning mb-3"></i>
                    <p style="font-size: 1.1rem;">${message}</p>
                </div>
            `;

            modalFooter.innerHTML = '';
            
            const confirmBtn = document.createElement('button');
            confirmBtn.className = 'btn btn-primary';
            confirmBtn.textContent = 'تأیید';
            confirmBtn.onclick = () => {
                modal.classList.remove('show');
                resolve(true);
            };

            const cancelBtn = document.createElement('button');
            cancelBtn.className = 'btn btn-secondary';
            cancelBtn.textContent = 'انصراف';
            cancelBtn.onclick = () => {
                modal.classList.remove('show');
                resolve(false);
            };

            modalFooter.appendChild(cancelBtn);
            modalFooter.appendChild(confirmBtn);

            const closeModal = () => {
                modal.classList.remove('show');
                resolve(false);
            };

            modalClose.onclick = closeModal;

            modal.classList.add('show');
        });
    }

    static showModal(title, content, buttons = []) {
        return new Promise((resolve) => {
            const modal = document.getElementById('mainModal');
            if (!modal) {
                resolve(null);
                return;
            }
            
            const modalTitle = document.getElementById('modalTitle');
            const modalBody = document.getElementById('modalBody');
            const modalFooter = document.getElementById('modalFooter');
            const modalClose = document.getElementById('modalClose');

            if (!modalTitle || !modalBody || !modalFooter || !modalClose) {
                resolve(null);
                return;
            }

            modalTitle.textContent = title;
            modalBody.innerHTML = content;

            modalFooter.innerHTML = '';
            
            buttons.forEach(button => {
                const btn = document.createElement('button');
                btn.className = button.class || 'btn btn-secondary';
                btn.textContent = button.text;
                btn.onclick = () => {
                    modal.classList.remove('show');
                    resolve(button.value);
                };
                modalFooter.appendChild(btn);
            });

            const closeModal = () => {
                modal.classList.remove('show');
                resolve(null);
            };

            modalClose.onclick = closeModal;

            modal.classList.add('show');
        });
    }

    static formatDate(dateString) {
        if (!dateString) return '-';
        try {
            const date = new Date(dateString);
            return date.toLocaleDateString('fa-IR', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });
        } catch (error) {
            return dateString;
        }
    }

    static formatDateTime(dateString) {
        if (!dateString) return '-';
        try {
            const date = new Date(dateString);
            return date.toLocaleDateString('fa-IR', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        } catch (error) {
            return dateString;
        }
    }

    static formatNumber(number) {
        if (number === undefined || number === null) return '0';
        return new Intl.NumberFormat('fa-IR').format(number);
    }

    static debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    static validateNationalId(nationalId) {
        if (!nationalId || nationalId.length !== 10) return false;
        
        const check = parseInt(nationalId[9]);
        let sum = 0;
        
        for (let i = 0; i < 9; i++) {
            sum += parseInt(nationalId[i]) * (10 - i);
        }
        
        const remainder = sum % 11;
        return (remainder < 2 && check === remainder) || (remainder >= 2 && check === 11 - remainder);
    }

    static validatePhone(phone) {
        const regex = /^09[0-9]{9}$/;
        return regex.test(phone);
    }
}

class DashboardManager {
    constructor() {
        console.log('در حال راه‌اندازی داشبورد...');
        
        this.authManager = new AuthManager();
        this.currentPage = 'dashboard';
        this.currentChart = null;
        
        if (!this.authManager.isAuthenticated()) {
            console.log('کاربر لاگین نکرده، هدایت به صفحه لاگین...');
            this.authManager.redirectToLogin();
            return;
        }
        
        console.log('کاربر لاگین کرده، شروع راه‌اندازی...');
        this.init();
    }

    async init() {
        try {
            this.initElements();
            this.initEventListeners();
            this.enableTableCardMode();
            this.initMobileMenu();
            await this.loadUserInfo();
            await this.loadPage('dashboard');
            this.authManager.startTokenRefresh();
            this.loadTheme();
            
            console.log('داشبورد با موفقیت راه‌اندازی شد');
        } catch (error) {
            console.error('خطا در راه‌اندازی داشبورد:', error);
            Utils.showToast('خطا در راه‌اندازی سیستم', 'error');
        }
    }

    initElements() {
        console.log('در حال مقداردهی المنت‌ها...');
        
        this.sidebarToggle = document.getElementById('sidebarToggle');
        this.sidebar = document.querySelector('.sidebar');
        this.themeToggle = document.getElementById('themeToggle');
        this.notificationBtn = document.getElementById('notificationBtn');
        this.logoutBtn = document.getElementById('logoutBtn');
        this.logoutHeaderBtn = document.getElementById('logoutHeaderBtn');
        this.mainContent = document.getElementById('mainContent');
        this.pageTitle = document.getElementById('pageTitle');
        this.breadcrumbCurrent = document.getElementById('breadcrumbCurrent');
        this.userName = document.getElementById('userName');
        this.profileName = document.getElementById('profileName');
        this.userRole = document.getElementById('userRole');
        this.loadingSpinner = document.getElementById('loadingSpinner');
    }

    initEventListeners() {
        console.log('در حال تنظیم event listeners...');
        
        if (this.sidebarToggle) {
            this.sidebarToggle.addEventListener('click', () => this.toggleSidebar());
        }
        
        if (this.themeToggle) {
            this.themeToggle.addEventListener('click', () => this.toggleTheme());
        }
        
        if (this.logoutBtn) {
            this.logoutBtn.addEventListener('click', (e) => this.handleLogout(e));
        }
        
        if (this.logoutHeaderBtn) {
            this.logoutHeaderBtn.addEventListener('click', (e) => this.handleLogout(e));
        }
        
        document.querySelectorAll('.submenu-toggle').forEach(toggle => {
            toggle.addEventListener('click', (e) => {
                e.preventDefault();
                const parent = toggle.parentElement;
                parent.classList.toggle('active');
            });
        });

        document.querySelectorAll('.nav-item a[data-page]').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const page = e.currentTarget.getAttribute('data-page');
                console.log(`کلیک روی منو: ${page}`);
                this.loadPage(page);
                
                document.querySelectorAll('.nav-item').forEach(item => {
                    item.classList.remove('active');
                });
                e.currentTarget.closest('.nav-item').classList.add('active');
            });
        });

        document.querySelector('.mark-all-read')?.addEventListener('click', () => {
            document.querySelectorAll('.notification-item.unread').forEach(item => {
                item.classList.remove('unread');
            });
            const notificationCount = document.getElementById('notificationCount');
            if (notificationCount) {
                notificationCount.textContent = '0';
            }
        });

        document.querySelector('.breadcrumb a[data-page="dashboard"]')?.addEventListener('click', (e) => {
            e.preventDefault();
            this.loadPage('dashboard');
        });
        
        console.log('Event listeners تنظیم شدند');
    }

    toggleSidebar() {
        if (this.sidebar) {
            this.sidebar.classList.toggle('collapsed');
        }
    }

    loadTheme() {
        const savedTheme = localStorage.getItem('theme') || 'light';
        document.body.className = `${savedTheme}-theme`;
        
        const icon = this.themeToggle?.querySelector('i');
        if (icon) {
            icon.className = savedTheme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
        }
    }

    toggleTheme() {
        const body = document.body;
        const isDark = body.classList.contains('dark-theme');
        body.classList.toggle('dark-theme');
        body.classList.toggle('light-theme');
        
        const icon = this.themeToggle?.querySelector('i');
        if (icon) {
            icon.className = isDark ? 'fas fa-moon' : 'fas fa-sun';
        }
        
        localStorage.setItem('theme', isDark ? 'light' : 'dark');
        
        Utils.showToast(`تم ${isDark ? 'روشن' : 'تیره'} فعال شد`, 'success');
    }

    getCurrentSearchValue() {
        switch(this.currentPage) {
            case 'province':
                const provinceSearch = document.getElementById('provinceSearch');
                return provinceSearch ? provinceSearch.value : '';
            case 'city':
                const citySearch = document.getElementById('citySearch');
                return citySearch ? citySearch.value : '';
            case 'village':
                const villageSearch = document.getElementById('villageSearch');
                return villageSearch ? villageSearch.value : '';
            case 'farmer':
                const farmerSearch = document.getElementById('farmerSearch');
                return farmerSearch ? farmerSearch.value : '';
            case 'users':
                const userSearch = document.getElementById('userSearch');
                return userSearch ? userSearch.value : '';
            default:
                return '';
        }
    }
    // به dashboard-script.js در کلاس DashboardManager اضافه شود
// بعد از initElements() در کلاس DashboardManager اضافه کنید
initMobileMenu() {
    // ایجاد دکمه منوی موبایل
    const mobileToggle = document.createElement('button');
    mobileToggle.className = 'mobile-menu-toggle';
    mobileToggle.innerHTML = '<i class="fas fa-bars"></i>';
    mobileToggle.title = 'باز کردن منو';
    document.body.appendChild(mobileToggle);
    
    // ایجاد overlay
    const overlay = document.createElement('div');
    overlay.className = 'sidebar-overlay';
    document.body.appendChild(overlay);
    
    // مدیریت کلیک‌ها
    mobileToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        this.sidebar.classList.add('show');
        overlay.classList.add('show');
        document.body.style.overflow = 'hidden'; // جلوگیری از اسکرول پشت منو
    });
    
    overlay.addEventListener('click', () => {
        this.sidebar.classList.remove('show');
        overlay.classList.remove('show');
        document.body.style.overflow = ''; // بازگشت اسکرول
    });
    
    // بستن منو با کلیک روی لینک‌ها
    document.querySelectorAll('.sidebar-nav a').forEach(link => {
        link.addEventListener('click', () => {
            this.sidebar.classList.remove('show');
            overlay.classList.remove('show');
            document.body.style.overflow = '';
        });
    });
    
    // بستن با کلید ESC
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            this.sidebar.classList.remove('show');
            overlay.classList.remove('show');
            document.body.style.overflow = '';
        }
    });
    
    // مدیریت ریسایز ویندو
    let resizeTimer;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
            if (window.innerWidth > 992) {
                // در دسکتاپ، مطمئن شو منو بسته است
                this.sidebar.classList.remove('show');
                overlay.classList.remove('show');
                document.body.style.overflow = '';
            }
        }, 250);
    });
}

// در کلاس DashboardManager این متد را اضافه کنید
enableTableCardMode() {
    const checkTableMode = () => {
        if (window.innerWidth <= 768) {
            // پیدا کردن همه جداول و اضافه کردن کلاس
            document.querySelectorAll('.table').forEach(table => {
                if (!table.classList.contains('table-card-mode')) {
                    table.classList.add('table-card-mode');
                    
                    // اضافه کردن data-label به سلول‌ها
                    const headers = Array.from(table.querySelectorAll('th')).map(th => th.textContent.trim());
                    table.querySelectorAll('tbody tr').forEach(row => {
                        const cells = row.querySelectorAll('td');
                        cells.forEach((cell, index) => {
                            if (headers[index]) {
                                cell.setAttribute('data-label', headers[index]);
                            }
                        });
                    });
                }
            });
        } else {
            // حذف حالت کارت در دسکتاپ
            document.querySelectorAll('.table-card-mode').forEach(table => {
                table.classList.remove('table-card-mode');
            });
        }
    };
    
    // چک اولیه
    checkTableMode();
    
    // چک در زمان تغییر سایز
    window.addEventListener('resize', checkTableMode);
}
    async handleLogout(e) {
        e.preventDefault();
        
        const confirmed = await Utils.confirm('آیا از خروج از حساب کاربری اطمینان دارید؟');
        if (confirmed) {
            await this.authManager.logout();
        }
    }

    async loadUserInfo() {
        try {
            const user = await this.authManager.getCurrentUser();
            if (user) {
                const displayName = user.fullname || user.username || 'کاربر';
                if (this.userName) {
                    this.userName.textContent = displayName;
                    console.log('نام کاربر تنظیم شد:', displayName);
                }
                if (this.profileName) {
                    this.profileName.textContent = displayName;
                }
                if (this.userRole) {
                    this.userRole.textContent = user.role_id === 1 ? 'مدیر' : 'کاربر';
                }
            } else {
                console.warn('هیچ اطلاعات کاربری یافت نشد');
            }
        } catch (error) {
            console.error('Error loading user info:', error);
        }
    }

    async loadPage(page) {
        console.log(`در حال بارگذاری صفحه: ${page}`);
        
        this.currentPage = page;
        this.showLoading();

        try {
            const template = document.getElementById(`${page}Template`);
            if (!template) {
                throw new Error(`قالب صفحه ${page} یافت نشد`);
            }

            if (this.mainContent) {
                this.mainContent.innerHTML = template.innerHTML;
                console.log(`قالب صفحه ${page} بارگذاری شد`);
            }
            
            this.updatePageTitle(page);
            
            switch(page) {
                case 'dashboard':
                    await this.loadDashboard();
                    break;
                case 'province':
                    await this.loadProvincePage();
                    break;
                case 'city':
                    await this.loadCityPage();
                    break;
                case 'village':
                    await this.loadVillagePage();
                    break;
                case 'farmer':
                    await this.loadFarmerPage();
                    break;
                case 'users':
                    await this.loadUsersPage();
                    break;
                default:
                    console.warn(`هیچ handler ای برای صفحه ${page} تعریف نشده`);
            }
            
            console.log(`صفحه ${page} با موفقیت بارگذاری شد`);
        } catch (error) {
            console.error(`خطا در بارگذاری صفحه ${page}:`, error);
            Utils.showToast(`خطا در بارگذاری صفحه ${page}`, 'error');
            
            if (this.mainContent) {
                this.mainContent.innerHTML = `
                    <div class="text-center py-5">
                        <i class="fas fa-exclamation-triangle fa-3x text-warning mb-3"></i>
                        <h3>خطا در بارگذاری صفحه</h3>
                        <p class="text-muted">${error.message}</p>
                        <button class="btn btn-primary mt-3" onclick="dashboard.loadPage('dashboard')">
                            بازگشت به داشبورد
                        </button>
                    </div>
                `;
            }
        } finally {
            this.hideLoading();
        }
    }

    updatePageTitle(page) {
        const titles = {
            'dashboard': 'داشبورد',
            'province': 'مدیریت استان‌ها',
            'city': 'مدیریت شهرستان‌ها',
            'village': 'مدیریت روستاها',
            'farmer': 'مدیریت کشاورزان',
            'users': 'مدیریت کاربران'
        };

        if (this.pageTitle) {
            this.pageTitle.textContent = titles[page] || 'داشبورد';
        }
        if (this.breadcrumbCurrent) {
            this.breadcrumbCurrent.textContent = titles[page] || 'داشبورد';
        }
    }

    showLoading() {
        if (this.loadingSpinner) {
            this.loadingSpinner.classList.remove('d-none');
        }
    }

    hideLoading() {
        if (this.loadingSpinner) {
            this.loadingSpinner.classList.add('d-none');
        }
    }

    // ==================== Dashboard Page ====================
    async loadDashboard() {
        console.log('بارگذاری داشبورد...');
        await this.loadDashboardStats();
        await this.loadRecentFarmers();
        this.initDashboardChart();
        
        document.querySelector('button[data-page="farmer"]')?.addEventListener('click', (e) => {
            e.preventDefault();
            this.loadPage('farmer');
        });
        
        console.log('داشبورد بارگذاری شد');
    }

    async loadDashboardStats() {
        console.log('در حال بارگذاری آمار داشبورد...');
        try {
            const [farmersRes, provincesRes, citiesRes, villagesRes] = await Promise.all([
                this.authManager.fetchWithAuth('/farmer/?page=1&size=1'),
                this.authManager.fetchWithAuth('/province/?page=1&size=1'),
                this.authManager.fetchWithAuth('/city/?page=1&size=1'),
                this.authManager.fetchWithAuth('/village/?page=1&size=1')
            ]);

            // کشاورزان
            if (farmersRes && farmersRes.total !== undefined) {
                const totalFarmers = document.getElementById('totalFarmers');
                if (totalFarmers) {
                    totalFarmers.textContent = Utils.formatNumber(farmersRes.total || 0);
                }
            }

            // استان‌ها
            if (provincesRes && provincesRes.total !== undefined) {
                const totalProvinces = document.getElementById('totalProvinces');
                if (totalProvinces) {
                    totalProvinces.textContent = Utils.formatNumber(provincesRes.total || 0);
                }
            }

            // شهرستان‌ها
            if (citiesRes && citiesRes.total !== undefined) {
                const totalCities = document.getElementById('totalCities');
                if (totalCities) {
                    totalCities.textContent = Utils.formatNumber(citiesRes.total || 0);
                }
            }

            // روستاها
            if (villagesRes && villagesRes.total !== undefined) {
                const totalVillages = document.getElementById('totalVillages');
                if (totalVillages) {
                    totalVillages.textContent = Utils.formatNumber(villagesRes.total || 0);
                }
            }
            
            console.log('آمار داشبورد بارگذاری شد');
        } catch (error) {
            console.error('Error loading dashboard stats:', error);
        }
    }

    async loadRecentFarmers() {
        try {
            const response = await this.authManager.fetchWithAuth('/farmer/?page=1&size=5&sort_by=created_at&sort_order=desc');
            
            if (response && response.items) {
                this.renderRecentFarmers(response.items || []);
            }
        } catch (error) {
            console.error('Error loading recent farmers:', error);
        }
    }

    renderRecentFarmers(farmers) {
        const tbody = document.getElementById('recentFarmersBody');
        if (!tbody) return;

        if (!farmers.length) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center">
                        <p class="text-muted">هیچ کشاورزی ثبت نشده است</p>
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = farmers.map(farmer => `
            <tr>
                <td>${farmer.full_name || '-'}</td>
                <td>${farmer.national_id || '-'}</td>
                <td>${farmer.father_name || '-'}</td>
                <td>${farmer.city_name || '-'}</td>
                <td>${farmer.phone_number || '-'}</td>
                <td>${Utils.formatDate(farmer.created_at)}</td>
                <td>
                    <button class="action-btn action-btn-view" onclick="dashboard.viewFarmer('${farmer.national_id}')">
                        <i class="fas fa-eye"></i>
                    </button>
                </td>
            </tr>
        `).join('');
    }

    async viewFarmer(nationalId) {
        try {
            const response = await this.authManager.fetchWithAuth(`/farmer/${nationalId}`);
            
            const modalContent = `
                <div class="farmer-details">
                    <div class="row mb-3">
                        <div class="col-6"><strong>نام کامل:</strong></div>
                        <div class="col-6">${response.full_name || '-'}</div>
                    </div>
                    <div class="row mb-3">
                        <div class="col-6"><strong>کد ملی:</strong></div>
                        <div class="col-6">${response.national_id || '-'}</div>
                    </div>
                    <div class="row mb-3">
                        <div class="col-6"><strong>نام پدر:</strong></div>
                        <div class="col-6">${response.father_name || '-'}</div>
                    </div>
                    <div class="row mb-3">
                        <div class="col-6"><strong>تلفن:</strong></div>
                        <div class="col-6">${response.phone_number || '-'}</div>
                    </div>
                    <div class="row mb-3">
                        <div class="col-6"><strong>آدرس:</strong></div>
                        <div class="col-6">${response.address || '-'}</div>
                    </div>
                    <div class="row mb-3">
                        <div class="col-6"><strong>روستا:</strong></div>
                        <div class="col-6">${response.village_name || response.village || '-'}</div>
                    </div>
                    <div class="row mb-3">
                        <div class="col-6"><strong>شهرستان:</strong></div>
                        <div class="col-6">${response.city_name || response.city || '-'}</div>
                    </div>
                    <div class="row mb-3">
                        <div class="col-6"><strong>استان:</strong></div>
                        <div class="col-6">${response.province_name || response.province || '-'}</div>
                    </div>
                    <div class="row mb-3">
                        <div class="col-6"><strong>تاریخ ثبت:</strong></div>
                        <div class="col-6">${Utils.formatDateTime(response.created_at)}</div>
                    </div>
                </div>
            `;

            await Utils.showModal('مشاهده کشاورز', modalContent, [
                { text: 'بستن', class: 'btn btn-primary' }
            ]);
        } catch (error) {
            Utils.showToast(`خطا در مشاهده کشاورز: ${error.message}`, 'error');
        }
    }

    initDashboardChart() {
        const ctx = document.getElementById('registrationChart')?.getContext('2d');
        if (!ctx) return;

        if (this.currentChart) {
            this.currentChart.destroy();
        }

        const months = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور'];
        
        this.currentChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: months,
                datasets: [
                    {
                        label: 'کشاورزان',
                        data: [12, 19, 15, 25, 22, 30],
                        borderColor: 'rgba(46, 204, 113, 1)',
                        backgroundColor: 'rgba(46, 204, 113, 0.1)',
                        borderWidth: 2,
                        fill: true,
                        tension: 0.4
                    },
                    {
                        label: 'کاربران',
                        data: [8, 12, 10, 15, 18, 22],
                        borderColor: 'rgba(52, 152, 219, 1)',
                        backgroundColor: 'rgba(52, 152, 219, 0.1)',
                        borderWidth: 2,
                        fill: true,
                        tension: 0.4
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'top',
                        rtl: true,
                        labels: {
                            font: {
                                family: 'Vazirmatn'
                            }
                        }
                    },
                    tooltip: {
                        rtl: true,
                        titleFont: {
                            family: 'Vazirmatn'
                        },
                        bodyFont: {
                            family: 'Vazirmatn'
                        }
                    }
                },
                scales: {
                    x: {
                        ticks: {
                            font: {
                                family: 'Vazirmatn'
                            }
                        }
                    },
                    y: {
                        beginAtZero: true,
                        ticks: {
                            font: {
                                family: 'Vazirmatn'
                            }
                        }
                    }
                }
            }
        });
    }

    // ==================== Province Management ====================
    async loadProvincePage() {
        console.log('بارگذاری صفحه استان‌ها...');
        await this.loadProvinces();
        this.initProvinceEvents();
    }

    async loadProvinces(page = 1, search = '', sortBy = 'created_at', sortOrder = 'desc') {
        try {
            let url = `/province/?page=${page}&size=10&sort_by=${sortBy}&sort_order=${sortOrder}`;
            
            if (search) {
                url += `&search=${encodeURIComponent(search)}`;
            }
            
            console.log(`درخواست استان‌ها: ${url}`);
            
            const response = await this.authManager.fetchWithAuth(url);
            
            console.log('پاسخ استان‌ها:', response);
            
            if (response && response.items) {
                this.renderProvincesTable(response.items, page);
                
                this.renderPagination('provincePagination', response.total || 0, page, 10, 
                    (newPage, newSearch) => {
                        const searchValue = document.getElementById('provinceSearch')?.value || newSearch || '';
                        this.loadProvinces(newPage, searchValue, sortBy, sortOrder);
                    }
                );
            } else {
                this.showEmptyState('provinceTableBody', 'استانی');
            }
        } catch (error) {
            console.error('خطا در بارگذاری استان‌ها:', error);
            Utils.showToast('خطا در بارگذاری استان‌ها', 'error');
        }
    }

    renderProvincesTable(provinces, page) {
        const tbody = document.getElementById('provinceTableBody');
        if (!tbody) return;

        if (!provinces || provinces.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="5" class="text-center">
                        <p class="text-muted">هیچ استانی ثبت نشده است</p>
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = provinces.map((province, index) => {
            const rowNumber = (page - 1) * 10 + index + 1;
            const provinceName = province.province || province.name || '-';
            return `
                <tr>
                    <td>${rowNumber}</td>
                    <td>${provinceName}</td>
                    <td>${Utils.formatNumber(province.city_count || 0)}</td>
                    <td>${Utils.formatDate(province.created_at)}</td>
                    <td>
                        <div class="action-buttons">
                            <button class="action-btn action-btn-edit" onclick="dashboard.editProvince('${provinceName}')">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="action-btn action-btn-delete" onclick="dashboard.deleteProvince('${provinceName}')">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }

    async editProvince(provinceName) {
        const result = await Utils.showModal('ویرایش استان', `
            <form id="editProvinceForm">
                <div class="form-group">
                    <label for="editProvinceName">نام استان</label>
                    <input type="text" class="form-control" id="editProvinceName" value="${provinceName}" required>
                </div>
            </form>
        `, [
            { text: 'انصراف', class: 'btn btn-secondary' },
            { text: 'ذخیره', class: 'btn btn-primary', value: 'save' }
        ]);

        if (result === 'save') {
            const newName = document.getElementById('editProvinceName').value.trim();
            if (!newName) {
                Utils.showToast('لطفاً نام استان را وارد کنید', 'error');
                return;
            }

            if (newName === provinceName) {
                Utils.showToast('نام جدید با نام فعلی یکسان است', 'info');
                return;
            }

            try {
                // برای ویرایش استان:
                // 1. ابتدا استان جدید ایجاد می‌کنیم
                await this.authManager.fetchWithAuth('/province/', {
                    method: 'POST',
                    body: JSON.stringify({ province: newName })
                });

                // 2. سپس استان قدیمی را حذف می‌کنیم
                await this.authManager.fetchWithAuth(`/province/${encodeURIComponent(provinceName)}`, {
                    method: 'DELETE'
                });

                Utils.showToast('استان با موفقیت ویرایش شد', 'success');
                await this.loadProvinces();
            } catch (error) {
                Utils.showToast(`خطا در ویرایش استان: ${error.message}`, 'error');
            }
        }
    }

    async deleteProvince(provinceName) {
        const confirmed = await Utils.confirm(`آیا از حذف استان "${provinceName}" اطمینان دارید؟`);
        if (confirmed) {
            try {
                // استفاده از نام استان برای حذف
                const response = await this.authManager.fetchWithAuth(`/province/${encodeURIComponent(provinceName)}`, {
                    method: 'DELETE'
                });

                Utils.showToast('استان با موفقیت حذف شد', 'success');
                await this.loadProvinces();
            } catch (error) {
                Utils.showToast(`خطا در حذف استان: ${error.message}`, 'error');
            }
        }
    }

    initProvinceEvents() {
        const addProvinceBtn = document.getElementById('addProvinceBtn');
        if (addProvinceBtn) {
            addProvinceBtn.addEventListener('click', () => this.showAddProvinceModal());
        }

        const searchInput = document.getElementById('provinceSearch');
        if (searchInput) {
            searchInput.addEventListener('input', Utils.debounce((e) => {
                this.loadProvinces(1, e.target.value);
            }, 500));
        }

        const sortSelect = document.getElementById('provinceSort');
        if (sortSelect) {
            sortSelect.addEventListener('change', (e) => {
                const sortValue = e.target.value;
                let sortBy = 'created_at';
                let sortOrder = 'desc';
                
                if (sortValue === 'name') {
                    sortBy = 'province';
                    sortOrder = 'asc';
                }
                
                this.loadProvinces(1, '', sortBy, sortOrder);
            });
        }
    }

    async showAddProvinceModal() {
        const result = await Utils.showModal('افزودن استان جدید', `
            <form id="addProvinceForm">
                <div class="form-group">
                    <label for="addProvinceName">نام استان *</label>
                    <input type="text" class="form-control" id="addProvinceName" placeholder="مثال: تهران" required>
                </div>
            </form>
        `, [
            { text: 'انصراف', class: 'btn btn-secondary' },
            { text: 'افزودن', class: 'btn btn-primary', value: 'add' }
        ]);

        if (result === 'add') {
            const name = document.getElementById('addProvinceName').value.trim();
            if (!name) {
                Utils.showToast('لطفاً نام استان را وارد کنید', 'error');
                return;
            }

            try {
                // ایجاد استان جدید
                const response = await this.authManager.fetchWithAuth('/province/', {
                    method: 'POST',
                    body: JSON.stringify({ province: name })
                });

                Utils.showToast('استان با موفقیت اضافه شد', 'success');
                await this.loadProvinces();
            } catch (error) {
                let errorMsg = 'خطا در افزودن استان';
                if (error.message.includes('422')) {
                    errorMsg = 'نام استان تکراری است یا فرمت آن صحیح نیست';
                } else if (error.message.includes('already exists')) {
                    errorMsg = 'این استان قبلاً ثبت شده است';
                }
                Utils.showToast(`${errorMsg}: ${error.message}`, 'error');
            }
        }
    }

    // ==================== City Management ====================
    async loadCityPage() {
        console.log('بارگذاری صفحه شهرستان‌ها...');
        await this.loadProvincesForFilter();
        await this.loadCities();
        this.initCityEvents();
    }

    async loadProvincesForFilter() {
        try {
            const response = await this.authManager.fetchWithAuth('/province/?size=100');
            if (response && response.items) {
                const select = document.getElementById('provinceFilter');
                if (select) {
                    select.innerHTML = '<option value="">همه استان‌ها</option>' +
                        response.items.map(province => 
                            `<option value="${province.id}">${province.province || province.name}</option>`
                        ).join('');
                }
            }
        } catch (error) {
            console.error('خطا در بارگذاری استان‌ها برای فیلتر:', error);
        }
    }

    async loadCities(page = 1, search = '', provinceId = '') {
        try {
            let url = `/city/?page=${page}&size=10&sort_by=created_at&sort_order=desc`;
            
            if (search) {
                url += `&search=${encodeURIComponent(search)}`;
            }
            
            if (provinceId) {
                url += `&province_id=${provinceId}`;
            }
            
            console.log(`درخواست شهرستان‌ها: ${url}`);
            
            const response = await this.authManager.fetchWithAuth(url);
            
            console.log('پاسخ شهرستان‌ها:', response);
            
            if (response && response.items) {
                this.renderCitiesTable(response.items, page);
                this.renderPagination('cityPagination', response.total || 0, page, 10, 
                    (newPage) => this.loadCities(newPage, search, provinceId));
            } else {
                this.showEmptyState('cityTableBody', 'شهرستانی');
            }
        } catch (error) {
            console.error('خطا در بارگذاری شهرستان‌ها:', error);
            Utils.showToast('خطا در بارگذاری شهرستان‌ها', 'error');
        }
    }

    renderCitiesTable(cities, page) {
        const tbody = document.getElementById('cityTableBody');
        if (!tbody) return;

        if (!cities || cities.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6" class="text-center">
                        <p class="text-muted">هیچ شهرستانی ثبت نشده است</p>
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = cities.map((city, index) => {
            const rowNumber = (page - 1) * 10 + index + 1;
            const cityName = city.city || city.name || '-';
            const provinceName = city.province_name || city.province || '-';
            return `
                <tr>
                    <td>${rowNumber}</td>
                    <td>${cityName}</td>
                    <td>${provinceName}</td>
                    <td>${Utils.formatNumber(city.village_count || 0)}</td>
                    <td>${Utils.formatDate(city.created_at)}</td>
                    <td>
                        <div class="action-buttons">
                            <button class="action-btn action-btn-edit" onclick="dashboard.editCity('${cityName}', '${provinceName}')">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="action-btn action-btn-delete" onclick="dashboard.deleteCity('${cityName}')">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }

    async editCity(cityName, provinceName) {
        try {
            // دریافت اطلاعات شهرستان و استان‌ها
            const provincesRes = await this.authManager.fetchWithAuth('/province/?size=100');
            
            if (!provincesRes || !provincesRes.items) {
                Utils.showToast('خطا در بارگذاری اطلاعات', 'error');
                return;
            }

            // پیدا کردن استان فعلی
            const currentProvince = provincesRes.items.find(province => 
                (province.province || province.name) === provinceName
            );

            const provinceOptions = provincesRes.items.map(province => 
                `<option value="${province.id}" ${currentProvince && province.id === currentProvince.id ? 'selected' : ''}>${province.province || province.name}</option>`
            ).join('');

            const result = await Utils.showModal('ویرایش شهرستان', `
                <form id="editCityForm">
                    <div class="form-group">
                        <label for="editCityName">نام شهرستان</label>
                        <input type="text" class="form-control" id="editCityName" value="${cityName}" required>
                    </div>
                    <div class="form-group">
                        <label for="editCityProvinceId">استان</label>
                        <select class="form-control" id="editCityProvinceId" required>
                            <option value="">انتخاب استان</option>
                            ${provinceOptions}
                        </select>
                    </div>
                </form>
            `, [
                { text: 'انصراف', class: 'btn btn-secondary' },
                { text: 'ذخیره', class: 'btn btn-primary', value: 'save' }
            ]);

            if (result === 'save') {
                const newName = document.getElementById('editCityName').value.trim();
                const provinceId = document.getElementById('editCityProvinceId').value;

                if (!newName || !provinceId) {
                    Utils.showToast('لطفاً همه فیلدها را پر کنید', 'error');
                    return;
                }

                if (newName === cityName && currentProvince && currentProvince.id.toString() === provinceId) {
                    Utils.showToast('هیچ تغییری ایجاد نشده است', 'info');
                    return;
                }

                try {
                    // ابتدا شهرستان جدید ایجاد کن
                    await this.authManager.fetchWithAuth('/city/', {
                        method: 'POST',
                        body: JSON.stringify({ 
                            city: newName,
                            province_id: parseInt(provinceId)
                        })
                    });

                    // سپس شهرستان قدیمی را حذف کن
                    await this.authManager.fetchWithAuth(`/city/${encodeURIComponent(cityName)}`, {
                        method: 'DELETE'
                    });

                    Utils.showToast('شهرستان با موفقیت ویرایش شد', 'success');
                } catch (error) {
                    Utils.showToast(`خطا در ویرایش شهرستان: ${error.message}`, 'error');
                }
                
                await this.loadCities();
            }
        } catch (error) {
            Utils.showToast(`خطا در ویرایش شهرستان: ${error.message}`, 'error');
        }
    }

    async deleteCity(cityName) {
        const confirmed = await Utils.confirm(`آیا از حذف شهرستان "${cityName}" اطمینان دارید؟`);
        if (confirmed) {
            try {
                const response = await this.authManager.fetchWithAuth(`/city/${encodeURIComponent(cityName)}`, {
                    method: 'DELETE'
                });

                Utils.showToast('شهرستان با موفقیت حذف شد', 'success');
                await this.loadCities();
            } catch (error) {
                Utils.showToast(`خطا در حذف شهرستان: ${error.message}`, 'error');
            }
        }
    }

    initCityEvents() {
        const addCityBtn = document.getElementById('addCityBtn');
        if (addCityBtn) {
            addCityBtn.addEventListener('click', () => this.showAddCityModal());
        }

        const provinceFilter = document.getElementById('provinceFilter');
        if (provinceFilter) {
            provinceFilter.addEventListener('change', (e) => {
                this.loadCities(1, '', e.target.value);
            });
        }

        const searchInput = document.getElementById('citySearch');
        if (searchInput) {
            searchInput.addEventListener('input', Utils.debounce((e) => {
                this.loadCities(1, e.target.value);
            }, 500));
        }
    }

    async showAddCityModal() {
        try {
            const response = await this.authManager.fetchWithAuth('/province/?size=100');
            if (!response || !response.items) {
                Utils.showToast('خطا در بارگذاری استان‌ها', 'error');
                return;
            }

            const options = response.items.map(province => 
                `<option value="${province.id}">${province.province || province.name}</option>`
            ).join('');

            const result = await Utils.showModal('افزودن شهرستان جدید', `
                <form id="addCityForm">
                    <div class="form-group">
                        <label for="addCityProvinceId">استان *</label>
                        <select class="form-control" id="addCityProvinceId" required>
                            <option value="">انتخاب استان</option>
                            ${options}
                        </select>
                    </div>
                    <div class="form-group">
                        <label for="addCityName">نام شهرستان *</label>
                        <input type="text" class="form-control" id="addCityName" placeholder="مثال: شیراز" required>
                    </div>
                </form>
            `, [
                { text: 'انصراف', class: 'btn btn-secondary' },
                { text: 'افزودن', class: 'btn btn-primary', value: 'add' }
            ]);

            if (result === 'add') {
                const provinceId = document.getElementById('addCityProvinceId').value;
                const name = document.getElementById('addCityName').value.trim();

                if (!provinceId || !name) {
                    Utils.showToast('لطفاً همه فیلدهای الزامی را پر کنید', 'error');
                    return;
                }

                // ایجاد شهرستان جدید با استفاده از province_id
                try {
                    const response = await this.authManager.fetchWithAuth('/city/', {
                        method: 'POST',
                        body: JSON.stringify({ 
                            city: name,
                            province_id: parseInt(provinceId)
                        })
                    });

                    Utils.showToast('شهرستان با موفقیت اضافه شد', 'success');
                    await this.loadCities();
                } catch (error) {
                    let errorMsg = 'خطا در افزودن شهرستان';
                    if (error.message.includes('already exists')) {
                        errorMsg = 'این شهرستان قبلاً ثبت شده است';
                    }
                    Utils.showToast(`${errorMsg}: ${error.message}`, 'error');
                }
            }
        } catch (error) {
            Utils.showToast(`خطا در افزودن شهرستان: ${error.message}`, 'error');
        }
    }

    // ==================== Village Management ====================
    async loadVillagePage() {
        console.log('بارگذاری صفحه روستاها...');
        await this.loadProvincesForVillageFilter();
        await this.loadCitiesForVillageFilter();
        await this.loadVillages();
        this.initVillageEvents();
    }

    async loadProvincesForVillageFilter() {
        try {
            const response = await this.authManager.fetchWithAuth('/province/?size=100');
            if (response && response.items) {
                const select = document.getElementById('villageProvinceFilter');
                if (select) {
                    select.innerHTML = '<option value="">همه استان‌ها</option>' +
                        response.items.map(province => 
                            `<option value="${province.id}">${province.province || province.name}</option>`
                        ).join('');
                    
                    // وقتی استان تغییر کرد، شهرستان‌های مربوطه را بارگذاری کن
                    select.addEventListener('change', async (e) => {
                        const provinceId = e.target.value;
                        await this.loadCitiesForVillageFilter(provinceId);
                    });
                }
            }
        } catch (error) {
            console.error('خطا در بارگذاری استان‌ها برای فیلتر:', error);
        }
    }

    async loadCitiesForVillageFilter(provinceId = '') {
        try {
            let url = '/city/?size=100';
            if (provinceId) {
                url += `&province_id=${provinceId}`;
            }
            
            const response = await this.authManager.fetchWithAuth(url);
            if (response && response.items) {
                const select = document.getElementById('villageCityFilter');
                if (select) {
                    const cities = response.items;
                    select.innerHTML = '<option value="">همه شهرستان‌ها</option>' +
                        cities.map(city => 
                            `<option value="${city.id}">${city.city || city.name} (${city.province_name || city.province})</option>`
                        ).join('');
                }
            }
        } catch (error) {
            console.error('خطا در بارگذاری شهرستان‌ها برای فیلتر:', error);
        }
    }

    async loadVillages(page = 1, search = '', cityId = '') {
        try {
            let url = `/village/?page=${page}&size=10&sort_by=created_at&sort_order=desc`;
            
            if (search) {
                url += `&search=${encodeURIComponent(search)}`;
            }
            
            if (cityId) {
                url += `&city_id=${cityId}`;
            }
            
            console.log(`درخواست روستاها: ${url}`);
            
            const response = await this.authManager.fetchWithAuth(url);
            
            console.log('پاسخ روستاها:', response);
            
            if (response && response.items) {
                this.renderVillagesTable(response.items, page);
                this.renderPagination('villagePagination', response.total || 0, page, 10, 
                    (newPage) => this.loadVillages(newPage, search, cityId));
            } else {
                this.showEmptyState('villageTableBody', 'روستایی');
            }
        } catch (error) {
            console.error('خطا در بارگذاری روستاها:', error);
            Utils.showToast('خطا در بارگذاری روستاها', 'error');
        }
    }

    renderVillagesTable(villages, page) {
        const tbody = document.getElementById('villageTableBody');
        if (!tbody) return;

        if (!villages || villages.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center">
                        <p class="text-muted">هیچ روستایی ثبت نشده است</p>
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = villages.map((village, index) => {
            const rowNumber = (page - 1) * 10 + index + 1;
            const villageName = village.village || village.name || '-';
            const cityName = village.city_name || village.city || '-';
            const provinceName = village.province_name || village.province || '-';
            const villageId = village.id || index + 1;
            return `
                <tr>
                    <td>${rowNumber}</td>
                    <td>${villageName}</td>
                    <td>${cityName}</td>
                    <td>${provinceName}</td>
                    <td>${Utils.formatNumber(village.farmer_count || 0)}</td>
                    <td>${Utils.formatDate(village.created_at)}</td>
                    <td>
                        <div class="action-buttons">
                            <button class="action-btn action-btn-edit" onclick="dashboard.editVillage(${villageId}, '${villageName}', '${cityName}')">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="action-btn action-btn-delete" onclick="dashboard.deleteVillage(${villageId}, '${villageName}')">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }

    initVillageEvents() {
        const addVillageBtn = document.getElementById('addVillageBtn');
        if (addVillageBtn) {
            addVillageBtn.addEventListener('click', () => this.showAddVillageModal());
        }

        const cityFilter = document.getElementById('villageCityFilter');
        if (cityFilter) {
            cityFilter.addEventListener('change', (e) => {
                this.loadVillages(1, '', e.target.value);
            });
        }

        const searchInput = document.getElementById('villageSearch');
        if (searchInput) {
            searchInput.addEventListener('input', Utils.debounce((e) => {
                this.loadVillages(1, e.target.value);
            }, 500));
        }
    }

    async showAddVillageModal() {
        try {
            // بارگذاری شهرستان‌ها
            const citiesRes = await this.authManager.fetchWithAuth('/city/?size=100');
            if (!citiesRes || !citiesRes.items) {
                Utils.showToast('خطا در بارگذاری شهرستان‌ها', 'error');
                return;
            }

            const options = citiesRes.items.map(city => 
                `<option value="${city.id}">${city.city || city.name} (${city.province_name || city.province})</option>`
            ).join('');

            const result = await Utils.showModal('افزودن روستای جدید', `
                <form id="addVillageForm">
                    <div class="form-group">
                        <label for="addVillageCityId">شهرستان *</label>
                        <select class="form-control" id="addVillageCityId" required>
                            <option value="">انتخاب شهرستان</option>
                            ${options}
                        </select>
                    </div>
                    <div class="form-group">
                        <label for="addVillageName">نام روستا *</label>
                        <input type="text" class="form-control" id="addVillageName" placeholder="مثال: روستای نمونه" required>
                    </div>
                </form>
            `, [
                { text: 'انصراف', class: 'btn btn-secondary' },
                { text: 'افزودن', class: 'btn btn-primary', value: 'add' }
            ]);

            if (result === 'add') {
                const cityId = document.getElementById('addVillageCityId').value;
                const name = document.getElementById('addVillageName').value.trim();

                if (!cityId || !name) {
                    Utils.showToast('لطفاً همه فیلدهای الزامی را پر کنید', 'error');
                    return;
                }

                try {
                    // ایجاد روستای جدید با استفاده از city_id
                    console.log('ایجاد روستا با داده‌های:', { village: name, city_id: parseInt(cityId) });
                    const response = await this.authManager.fetchWithAuth('/village/', {
                        method: 'POST',
                        body: JSON.stringify({ 
                            village: name,
                            city_id: parseInt(cityId)
                        })
                    });

                    console.log('پاسخ ایجاد روستا:', response);
                    Utils.showToast('روستا با موفقیت اضافه شد', 'success');
                    await this.loadVillages();
                } catch (error) {
                    console.error('خطا در افزودن روستا:', error);
                    let errorMsg = 'خطا در افزودن روستا';
                    if (error.message.includes('422')) {
                        errorMsg = 'اطلاعات وارد شده معتبر نیست';
                    } else if (error.message.includes('already exists')) {
                        errorMsg = 'این روستا قبلاً ثبت شده است';
                    }
                    Utils.showToast(`${errorMsg}: ${error.message}`, 'error');
                }
            }
        } catch (error) {
            console.error('خطا در نمایش مودال روستا:', error);
            Utils.showToast(`خطا در افزودن روستا: ${error.message}`, 'error');
        }
    }

    async editVillage(villageId, villageName, cityName) {
        try {
            // دریافت اطلاعات شهرستان‌ها
            const citiesRes = await this.authManager.fetchWithAuth('/city/?size=100');
            
            if (!citiesRes || !citiesRes.items) {
                Utils.showToast('خطا در بارگذاری اطلاعات', 'error');
                return;
            }

            // پیدا کردن شهرستان فعلی
            const currentCity = citiesRes.items.find(city => 
                (city.city || city.name) === cityName
            );

            const cityOptions = citiesRes.items.map(city => 
                `<option value="${city.id}" ${currentCity && city.id === currentCity.id ? 'selected' : ''}>${city.city || city.name} (${city.province_name || city.province})</option>`
            ).join('');

            const result = await Utils.showModal('ویرایش روستا', `
                <form id="editVillageForm">
                    <div class="form-group">
                        <label for="editVillageName">نام روستا</label>
                        <input type="text" class="form-control" id="editVillageName" value="${villageName}" required>
                    </div>
                    <div class="form-group">
                        <label for="editVillageCityId">شهرستان</label>
                        <select class="form-control" id="editVillageCityId" required>
                            <option value="">انتخاب شهرستان</option>
                            ${cityOptions}
                        </select>
                    </div>
                </form>
            `, [
                { text: 'انصراف', class: 'btn btn-secondary' },
                { text: 'ذخیره', class: 'btn btn-primary', value: 'save' }
            ]);

            if (result === 'save') {
                const newName = document.getElementById('editVillageName').value.trim();
                const cityId = document.getElementById('editVillageCityId').value;

                if (!newName || !cityId) {
                    Utils.showToast('لطفاً همه فیلدها را پر کنید', 'error');
                    return;
                }

                // توجه: API شما PUT برای روستا ندارد، بنابراین نمی‌توان ویرایش کرد
                // فقط می‌توانیم پیام مناسب نمایش دهیم
                Utils.showToast('ویرایش روستا در حال حاضر از طریق API پشتیبانی نمی‌شود', 'warning');
            }
        } catch (error) {
            Utils.showToast(`خطا در ویرایش روستا: ${error.message}`, 'error');
        }
    }

    async deleteVillage(villageId, villageName) {
        const confirmed = await Utils.confirm(`آیا از حذف روستای "${villageName}" اطمینان دارید؟`);
        if (confirmed) {
            try {
                // توجه: بر اساس مستندات API شما، DELETE برای روستا با نام روستا کار می‌کند نه ID
                // اما ممکن است API شما متفاوت باشد
                console.log('در حال حذف روستا با نام:', villageName);
                
                // سعی می‌کنیم با نام حذف کنیم
                const response = await this.authManager.fetchWithAuth(`/village/${encodeURIComponent(villageName)}`, {
                    method: 'DELETE'
                });

                console.log('پاسخ حذف روستا:', response);
                Utils.showToast('روستا با موفقیت حذف شد', 'success');
                await this.loadVillages();
            } catch (error) {
                console.error('خطا در حذف روستا:', error);
                Utils.showToast(`خطا در حذف روستا: ${error.message}`, 'error');
                
                // اگر با نام کار نکرد، سعی می‌کنیم با ID حذف کنیم
                if (error.message.includes('404') || error.message.includes('Not Found')) {
                    Utils.showToast('روش حذف روستا از طریق API پشتیبانی نمی‌شود', 'warning');
                }
            }
        }
    }

    // ==================== Farmer Management ====================
    async loadFarmerPage() {
        console.log('بارگذاری صفحه کشاورزان...');
        await this.loadFarmers();
        this.initFarmerEvents();
    }

    async loadFarmers(page = 1, search = '', provinceId = '') {
        try {
            let url = `/farmer/?page=${page}&size=10&sort_by=created_at&sort_order=desc`;
            
            if (search) {
                url += `&search=${encodeURIComponent(search)}`;
            }
            
            console.log(`درخواست کشاورزان: ${url}`);
            
            const response = await this.authManager.fetchWithAuth(url);
            
            console.log('پاسخ کشاورزان:', response);
            
            if (response && response.items) {
                this.renderFarmersTable(response.items, page);
                this.renderPagination('farmerPagination', response.total || 0, page, 10, 
                    (newPage) => this.loadFarmers(newPage, search, provinceId));
            } else {
                this.showEmptyState('farmerTableBody', 'کشاورزی');
            }
        } catch (error) {
            console.error('خطا در بارگذاری کشاورزان:', error);
            Utils.showToast('خطا در بارگذاری کشاورزان', 'error');
        }
    }

    renderFarmersTable(farmers, page) {
        const tbody = document.getElementById('farmerTableBody');
        if (!tbody) return;

        if (!farmers || farmers.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="10" class="text-center">
                        <p class="text-muted">هیچ کشاورزی ثبت نشده است</p>
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = farmers.map((farmer, index) => {
            const rowNumber = (page - 1) * 10 + index + 1;
            
            const formatSheba = (sheba) => {
                if (!sheba) return '-';
                const cleanSheba = sheba.replace(/\s+/g, '').toUpperCase();
                if (cleanSheba.length === 26 && cleanSheba.startsWith('IR')) {
                    const parts = [
                        cleanSheba.substring(0, 4),
                        cleanSheba.substring(4, 8),
                        cleanSheba.substring(8, 12),
                        cleanSheba.substring(12, 16),
                        cleanSheba.substring(16, 20),
                        cleanSheba.substring(20, 24),
                        cleanSheba.substring(24, 26)
                    ];
                    return parts.join(' ');
                }
                return sheba;
            };
            
            const formatCard = (card) => {
                if (!card) return '-';
                const cleanCard = card.replace(/\s+/g, '');
                if (cleanCard.length === 16) {
                    return '**** **** **** ' + cleanCard.slice(-4);
                }
                return card;
            };
            
            return `
                <tr>
                    <td>${rowNumber}</td>
                    <td>${farmer.full_name || '-'}</td>
                    <td>${farmer.national_id || '-'}</td>
                    <td>${farmer.father_name || '-'}</td>
                    <td>${farmer.phone_number || '-'}</td>
                    <td>${formatSheba(farmer.sheba_number_1) || '-'}</td>
                    <td>${formatSheba(farmer.sheba_number_2) || '-'}</td>
                    <td>${formatCard(farmer.card_number) || '-'}</td>
                    <td>${farmer.address ? farmer.address.substring(0, 30) + (farmer.address.length > 30 ? '...' : '') : '-'}</td>
                    <td>${Utils.formatDate(farmer.created_at)}</td>
                    <td>
                        <div class="action-buttons">
                            <button class="action-btn action-btn-view" onclick="dashboard.viewFarmer('${farmer.national_id}')">
                                <i class="fas fa-eye"></i>
                            </button>
                            <button class="action-btn action-btn-edit" onclick="dashboard.editFarmer('${farmer.national_id}')">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="action-btn action-btn-delete" onclick="dashboard.deleteFarmer('${farmer.national_id}', '${farmer.full_name}')">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }

    async editFarmer(nationalId) {
        try {
            const response = await this.authManager.fetchWithAuth(`/farmer/${nationalId}`);
            
            console.log('داده‌های دریافت شده برای ویرایش:', response);

            const result = await Utils.showModal('ویرایش کشاورز', `
                <form id="editFarmerForm">
                    <div class="row">
                        <div class="col-6">
                            <div class="form-group">
                                <label for="editFarmerFullName">نام کامل *</label>
                                <input type="text" class="form-control" id="editFarmerFullName" 
                                    value="${response.full_name || ''}" required>
                            </div>
                        </div>
                        <div class="col-6">
                            <div class="form-group">
                                <label for="editFarmerNationalId">کد ملی *</label>
                                <input type="text" class="form-control" id="editFarmerNationalId" 
                                    value="${response.national_id || ''}" required readonly>
                            </div>
                        </div>
                    </div>
                    <div class="row">
                        <div class="col-6">
                            <div class="form-group">
                                <label for="editFarmerFatherName">نام پدر *</label>
                                <input type="text" class="form-control" id="editFarmerFatherName" 
                                    value="${response.father_name || ''}" required>
                            </div>
                        </div>
                        <div class="col-6">
                            <div class="form-group">
                                <label for="editFarmerPhone">تلفن *</label>
                                <input type="tel" class="form-control" id="editFarmerPhone" 
                                    value="${response.phone_number || ''}" required>
                            </div>
                        </div>
                    </div>
                    <div class="row">
                        <div class="col-6">
                            <div class="form-group">
                                <label for="editFarmerSheba1">شماره شبا اول *</label>
                                <input type="text" class="form-control" id="editFarmerSheba1" 
                                    value="${response.sheba_number_1 || ''}" required>
                            </div>
                        </div>
                        <div class="col-6">
                            <div class="form-group">
                                <label for="editFarmerSheba2">شماره شبا دوم</label>
                                <input type="text" class="form-control" id="editFarmerSheba2" 
                                    value="${response.sheba_number_2 || ''}">
                                <small class="text-muted">(اختیاری)</small>
                            </div>
                        </div>
                    </div>
                    <div class="row">
                        <div class="col-6">
                            <div class="form-group">
                                <label for="editFarmerCardNumber">شماره کارت *</label>
                                <input type="text" class="form-control" id="editFarmerCardNumber" 
                                    value="${response.card_number || ''}" required>
                            </div>
                        </div>
                    </div>
                    <div class="form-group">
                        <label for="editFarmerAddress">آدرس</label>
                        <textarea class="form-control" id="editFarmerAddress" rows="3">${response.address || ''}</textarea>
                    </div>
                </form>
            `, [
                { text: 'انصراف', class: 'btn btn-secondary' },
                { text: 'ذخیره', class: 'btn btn-primary', value: 'save' }
            ]);

            if (result === 'save') {
                const fullName = document.getElementById('editFarmerFullName').value.trim();
                const fatherName = document.getElementById('editFarmerFatherName').value.trim();
                const phone = document.getElementById('editFarmerPhone').value.trim();
                const sheba1 = document.getElementById('editFarmerSheba1').value.trim();
                const sheba2 = document.getElementById('editFarmerSheba2').value.trim();
                const cardNumber = document.getElementById('editFarmerCardNumber').value.trim();
                const address = document.getElementById('editFarmerAddress').value.trim();

                if (!fullName || !fatherName || !phone || !sheba1 || !cardNumber) {
                    Utils.showToast('لطفاً فیلدهای الزامی را پر کنید', 'error');
                    return;
                }

                if (!Utils.validatePhone(phone)) {
                    Utils.showToast('شماره تلفن وارد شده معتبر نیست (فرمت: 09xxxxxxxxx)', 'error');
                    return;
                }

                const cleanSheba1 = sheba1.replace(/\s+/g, '').toUpperCase();
                if (!this.validateSheba(cleanSheba1)) {
                    Utils.showToast('شماره شبا اول معتبر نیست (فرمت: IRxx xxxx xxxx xxxx xxxx xxxx)', 'error');
                    return;
                }

                if (sheba2) {
                    const cleanSheba2 = sheba2.replace(/\s+/g, '').toUpperCase();
                    if (!this.validateSheba(cleanSheba2)) {
                        Utils.showToast('شماره شبا دوم معتبر نیست (فرمت: IRxx xxxx xxxx xxxx xxxx xxxx)', 'error');
                        return;
                    }
                }

                const cleanCardNumber = cardNumber.replace(/\s+/g, '');
                if (!this.validateCardNumber(cleanCardNumber)) {
                    Utils.showToast('شماره کارت معتبر نیست (۱۶ رقم)', 'error');
                    return;
                }

                const farmerData = {
                    full_name: fullName,
                    father_name: fatherName,
                    phone_number: phone,
                    sheba_number_1: cleanSheba1,
                    card_number: cleanCardNumber
                };

                if (address) farmerData.address = address;
                if (sheba2) {
                    farmerData.sheba_number_2 = sheba2.replace(/\s+/g, '').toUpperCase();
                }

                console.log('داده‌های ارسالی برای ویرایش:', farmerData);

                const updateResponse = await this.authManager.fetchWithAuth(`/farmer/${nationalId}`, {
                    method: 'PUT',
                    body: JSON.stringify(farmerData)
                });

                Utils.showToast('کشاورز با موفقیت ویرایش شد', 'success');
                await this.loadFarmers();
            }
        } catch (error) {
            console.error('خطا در ویرایش کشاورز:', error);
            Utils.showToast(`خطا در ویرایش کشاورز: ${error.message}`, 'error');
        }
    }

    async deleteFarmer(nationalId, name) {
        const confirmed = await Utils.confirm(`آیا از حذف کشاورز "${name}" اطمینان دارید؟`);
        if (confirmed) {
            try {
                const response = await this.authManager.fetchWithAuth(`/farmer/${nationalId}`, {
                    method: 'DELETE'
                });

                Utils.showToast('کشاورز با موفقیت حذف شد', 'success');
                await this.loadFarmers();
            } catch (error) {
                Utils.showToast(`خطا در حذف کشاورز: ${error.message}`, 'error');
            }
        }
    }

    initFarmerEvents() {
        const addFarmerBtn = document.getElementById('addFarmerBtn');
        if (addFarmerBtn) {
            addFarmerBtn.addEventListener('click', () => this.showAddFarmerModal());
        }

        const searchInput = document.getElementById('farmerSearch');
        if (searchInput) {
            searchInput.addEventListener('input', Utils.debounce((e) => {
                this.loadFarmers(1, e.target.value);
            }, 500));
        }
    }

    async showAddFarmerModal() {
        const result = await Utils.showModal('افزودن کشاورز جدید', `
            <form id="addFarmerForm">
                <div class="row">
                    <div class="col-6">
                        <div class="form-group">
                            <label for="addFarmerFullName">نام کامل *</label>
                            <input type="text" class="form-control" id="addFarmerFullName" required>
                        </div>
                    </div>
                    <div class="col-6">
                        <div class="form-group">
                            <label for="addFarmerNationalId">کد ملی *</label>
                            <input type="text" class="form-control" id="addFarmerNationalId" required>
                        </div>
                    </div>
                </div>
                <div class="row">
                    <div class="col-6">
                        <div class="form-group">
                            <label for="addFarmerFatherName">نام پدر *</label>
                            <input type="text" class="form-control" id="addFarmerFatherName" required>
                        </div>
                    </div>
                    <div class="col-6">
                        <div class="form-group">
                            <label for="addFarmerPhone">تلفن *</label>
                            <input type="tel" class="form-control" id="addFarmerPhone" required>
                        </div>
                    </div>
                </div>
                <div class="row">
                    <div class="col-6">
                        <div class="form-group">
                            <label for="addFarmerSheba1">شماره شبا اول *</label>
                            <input type="text" class="form-control" id="addFarmerSheba1" required 
                                placeholder="IRxx xxxx xxxx xxxx xxxx xxxx">
                        </div>
                    </div>
                    <div class="col-6">
                        <div class="form-group">
                            <label for="addFarmerSheba2">شماره شبا دوم</label>
                            <input type="text" class="form-control" id="addFarmerSheba2" 
                                placeholder="IRxx xxxx xxxx xxxx xxxx xxxx">
                            <small class="text-muted">(اختیاری)</small>
                        </div>
                    </div>
                </div>
                <div class="row">
                    <div class="col-6">
                        <div class="form-group">
                            <label for="addFarmerCardNumber">شماره کارت *</label>
                            <input type="text" class="form-control" id="addFarmerCardNumber" required 
                                placeholder="۱۶ رقم">
                        </div>
                    </div>
                </div>
                <div class="form-group">
                    <label for="addFarmerAddress">آدرس</label>
                    <textarea class="form-control" id="addFarmerAddress" rows="3"></textarea>
                </div>
            </form>
        `, [
            { text: 'انصراف', class: 'btn btn-secondary' },
            { text: 'افزودن', class: 'btn btn-primary', value: 'add' }
        ]);

        if (result === 'add') {
            const fullName = document.getElementById('addFarmerFullName').value.trim();
            const nationalId = document.getElementById('addFarmerNationalId').value.trim();
            const fatherName = document.getElementById('addFarmerFatherName').value.trim();
            const phone = document.getElementById('addFarmerPhone').value.trim();
            const sheba1 = document.getElementById('addFarmerSheba1').value.trim();
            const sheba2 = document.getElementById('addFarmerSheba2').value.trim();
            const cardNumber = document.getElementById('addFarmerCardNumber').value.trim();
            const address = document.getElementById('addFarmerAddress').value.trim();

            if (!fullName || !nationalId || !fatherName || !phone || !sheba1 || !cardNumber) {
                Utils.showToast('لطفاً فیلدهای الزامی را پر کنید', 'error');
                return;
            }

            if (!Utils.validateNationalId(nationalId)) {
                Utils.showToast('کد ملی وارد شده معتبر نیست', 'error');
                return;
            }

            if (!Utils.validatePhone(phone)) {
                Utils.showToast('شماره تلفن وارد شده معتبر نیست (فرمت: 09xxxxxxxxx)', 'error');
                return;
            }

            const cleanSheba1 = sheba1.replace(/\s+/g, '').toUpperCase();
            if (!this.validateSheba(cleanSheba1)) {
                Utils.showToast('شماره شبا اول معتبر نیست (فرمت: IRxx xxxx xxxx xxxx xxxx xxxx)', 'error');
                return;
            }

            let cleanSheba2 = null;
            if (sheba2) {
                cleanSheba2 = sheba2.replace(/\s+/g, '').toUpperCase();
                if (!this.validateSheba(cleanSheba2)) {
                    Utils.showToast('شماره شبا دوم معتبر نیست (فرمت: IRxx xxxx xxxx xxxx xxxx xxxx)', 'error');
                    return;
                }
            }

            const cleanCardNumber = cardNumber.replace(/\s+/g, '');
            if (!this.validateCardNumber(cleanCardNumber)) {
                Utils.showToast('شماره کارت معتبر نیست (۱۶ رقم)', 'error');
                return;
            }

            const farmerData = {
                full_name: fullName,
                national_id: nationalId,
                father_name: fatherName,
                phone_number: phone,
                sheba_number_1: cleanSheba1,
                card_number: cleanCardNumber
            };

            if (address) farmerData.address = address;
            if (cleanSheba2) {
                farmerData.sheba_number_2 = cleanSheba2;
            }

            console.log('داده‌های ارسالی برای ایجاد:', farmerData);

            try {
                const response = await this.authManager.fetchWithAuth('/farmer/', {
                    method: 'POST',
                    body: JSON.stringify(farmerData)
                });

                console.log('پاسخ ایجاد کشاورز:', response);
                Utils.showToast('کشاورز با موفقیت ثبت شد', 'success');
                await this.loadFarmers();
            } catch (error) {
                console.error('خطا در ثبت کشاورز:', error);
                Utils.showToast(`خطا در ثبت کشاورز: ${error.message}`, 'error');
            }
        }
    }

    validateSheba(sheba) {
        const shebaRegex = /^IR\d{24}$/;
        return shebaRegex.test(sheba);
    }

    validateCardNumber(cardNumber) {
        const cardRegex = /^\d{16}$/;
        return cardRegex.test(cardNumber);
    }

    // ==================== Users Management ====================
    async loadUsersPage() {
        console.log('بارگذاری صفحه کاربران...');
        await this.loadUsers();
        this.initUsersEvents();
    }

    async loadUsers(page = 1, search = '') {
        try {
            let url = `/users/?page=${page}&size=10&sort_by=created_at&sort_order=desc`;
            
            if (search) {
                url += `&search=${encodeURIComponent(search)}`;
            }
            
            const response = await this.authManager.fetchWithAuth(url);
            
            if (response && response.items) {
                this.renderUsersTable(response.items, page);
                this.renderPagination('userPagination', response.total || 0, page, 10, (newPage) => this.loadUsers(newPage, search));
            } else {
                this.showEmptyState('userTableBody', 'کاربری');
            }
        } catch (error) {
            console.error('خطا در بارگذاری کاربران:', error);
            Utils.showToast('خطا در بارگذاری کاربران', 'error');
        }
    }

    renderUsersTable(users, page) {
        const tbody = document.getElementById('userTableBody');
        if (!tbody) return;

        if (!users || users.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="9" class="text-center">
                        <p class="text-muted">هیچ کاربری ثبت نشده است</p>
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = users.map((user, index) => {
            const rowNumber = (page - 1) * 10 + index + 1;
            return `
                <tr>
                    <td>${rowNumber}</td>
                    <td>${user.username || '-'}</td>
                    <td>${user.fullname || '-'}</td>
                    <td>${user.email || '-'}</td>
                    <td>${user.phone_number || '-'}</td>
                    <td>
                        <span class="badge ${user.role_id === 1 ? 'badge-primary' : 'badge-secondary'}">
                            ${user.role_id === 1 ? 'مدیر' : 'کاربر'}
                        </span>
                    </td>
                    <td>
                        <span class="badge ${!user.disabled ? 'badge-success' : 'badge-danger'}">
                            ${!user.disabled ? 'فعال' : 'غیرفعال'}
                        </span>
                    </td>
                    <td>${Utils.formatDate(user.created_at)}</td>
                    <td>
                        <div class="action-buttons">
                            <button class="action-btn action-btn-edit" onclick="dashboard.editUser(${user.id})">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="action-btn action-btn-delete" onclick="dashboard.deleteUser(${user.id}, '${user.username}')">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }

    initUsersEvents() {
        const addUserBtn = document.getElementById('addUserBtn');
        if (addUserBtn) {
            addUserBtn.addEventListener('click', () => this.showAddUserModal());
        }

        const searchInput = document.getElementById('userSearch');
        if (searchInput) {
            searchInput.addEventListener('input', Utils.debounce((e) => {
                this.loadUsers(1, e.target.value);
            }, 500));
        }
    }

    async showAddUserModal() {
        const result = await Utils.showModal('افزودن کاربر جدید', `
            <form id="addUserForm">
                <div class="row">
                    <div class="col-6">
                        <div class="form-group">
                            <label for="addUserUsername">نام کاربری *</label>
                            <input type="text" class="form-control" id="addUserUsername" required>
                        </div>
                    </div>
                    <div class="col-6">
                        <div class="form-group">
                            <label for="addUserPassword">رمز عبور *</label>
                            <input type="password" class="form-control" id="addUserPassword" required minlength="6">
                        </div>
                    </div>
                </div>
                <div class="row">
                    <div class="col-6">
                        <div class="form-group">
                            <label for="addUserFullName">نام کامل *</label>
                            <input type="text" class="form-control" id="addUserFullName" required>
                        </div>
                    </div>
                    <div class="col-6">
                        <div class="form-group">
                            <label for="addUserEmail">ایمیل *</label>
                            <input type="email" class="form-control" id="addUserEmail" required>
                        </div>
                    </div>
                </div>
                <div class="row">
                    <div class="col-6">
                        <div class="form-group">
                            <label for="addUserPhone">شماره تلفن</label>
                            <input type="tel" class="form-control" id="addUserPhone">
                        </div>
                    </div>
                    <div class="col-6">
                        <div class="form-group">
                            <label for="addUserRole">نقش *</label>
                            <select class="form-control" id="addUserRole" required>
                                <option value="1">مدیر</option>
                                <option value="2">کاربر عادی</option>
                            </select>
                        </div>
                    </div>
                </div>
                <div class="form-check">
                    <input type="checkbox" class="form-check-input" id="addUserDisabled" value="true">
                    <label class="form-check-label" for="addUserDisabled">غیرفعال کردن کاربر</label>
                </div>
            </form>
        `, [
            { text: 'انصراف', class: 'btn btn-secondary' },
            { text: 'افزودن', class: 'btn btn-primary', value: 'add' }
        ]);

        if (result === 'add') {
            const username = document.getElementById('addUserUsername').value.trim();
            const password = document.getElementById('addUserPassword').value;
            const fullname = document.getElementById('addUserFullName').value.trim();
            const email = document.getElementById('addUserEmail').value.trim();
            const phone = document.getElementById('addUserPhone').value.trim();
            const roleId = document.getElementById('addUserRole').value;
            const disabled = document.getElementById('addUserDisabled').checked;

            if (!username || !password || !fullname || !email || !roleId) {
                Utils.showToast('لطفاً فیلدهای الزامی را پر کنید', 'error');
                return;
            }

            if (password.length < 6) {
                Utils.showToast('رمز عبور باید حداقل ۶ کاراکتر باشد', 'error');
                return;
            }

            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                Utils.showToast('فرمت ایمیل صحیح نیست', 'error');
                return;
            }

            try {
                const userData = {
                    username: username,
                    password: password,
                    fullname: fullname,
                    email: email,
                    disabled: disabled,
                    role_id: parseInt(roleId)
                };

                if (phone) {
                    userData.phone_number = phone;
                }

                const response = await this.authManager.fetchWithAuth('/users/admin/', {
                    method: 'POST',
                    body: JSON.stringify(userData)
                });

                Utils.showToast('کاربر با موفقیت اضافه شد', 'success');
                await this.loadUsers();
            } catch (error) {
                let errorMsg = 'خطا در ایجاد کاربر';
                
                if (error.message.includes('400')) {
                    errorMsg = 'نام کاربری یا ایمیل تکراری است';
                } else if (error.message.includes('422')) {
                    errorMsg = 'اطلاعات وارد شده معتبر نیست';
                } else if (error.message.includes('403')) {
                    errorMsg = 'شما دسترسی ایجاد کاربر جدید را ندارید';
                }
                
                Utils.showToast(`${errorMsg}`, 'error');
            }
        }
    }

    async deleteUser(userId, username) {
        const confirmed = await Utils.confirm(`آیا از حذف کاربر "${username}" اطمینان دارید؟`);
        if (confirmed) {
            try {
                const response = await this.authManager.fetchWithAuth(`/users/${userId}`, {
                    method: 'DELETE'
                });

                Utils.showToast('کاربر با موفقیت حذف شد', 'success');
                await this.loadUsers();
            } catch (error) {
                Utils.showToast(`خطا در حذف کاربر: ${error.message}`, 'error');
            }
        }
    }

    // ==================== Helper Methods ====================
    showEmptyState(containerId, itemName) {
        const container = document.getElementById(containerId);
        if (container) {
            container.innerHTML = `
                <tr>
                    <td colspan="100%" class="text-center">
                        <p class="text-muted">هیچ ${itemName} یافت نشد</p>
                    </td>
                </tr>
            `;
        }
    }

    renderPagination(containerId, total, page, size, loadFunction) {
        const container = document.getElementById(containerId);
        if (!container) return;
        
        const totalPages = Math.ceil(total / size);
        if (totalPages <= 1) {
            container.innerHTML = '';
            return;
        }

        let startPage, endPage;
        if (totalPages <= 7) {
            startPage = 1;
            endPage = totalPages;
        } else {
            if (page <= 4) {
                startPage = 1;
                endPage = 7;
            } else if (page + 3 >= totalPages) {
                startPage = totalPages - 6;
                endPage = totalPages;
            } else {
                startPage = page - 3;
                endPage = page + 3;
            }
        }

        let html = `
            <div class="pagination">
                <div class="pagination-info">
                    ${Utils.formatNumber(total)} مورد | صفحه ${Utils.formatNumber(page)} از ${Utils.formatNumber(totalPages)}
                </div>
                <div class="pagination-buttons">
        `;
        
        if (page > 1) {
            html += `
                <button class="btn btn-outline-primary pagination-btn" data-page="${page - 1}">
                    <i class="fas fa-chevron-right"></i>
                    <span>قبلی</span>
                </button>
            `;
        }
        
        if (startPage > 1) {
            html += `
                <button class="btn btn-outline-primary pagination-btn" data-page="1">
                    1
                </button>
            `;
            if (startPage > 2) {
                html += `<span class="pagination-dots">...</span>`;
            }
        }
        
        for (let i = startPage; i <= endPage; i++) {
            if (i === page) {
                html += `
                    <button class="btn btn-primary pagination-btn active" data-page="${i}">
                        ${i}
                    </button>
                `;
            } else {
                html += `
                    <button class="btn btn-outline-primary pagination-btn" data-page="${i}">
                        ${i}
                    </button>
                `;
            }
        }
        
        if (endPage < totalPages) {
            if (endPage < totalPages - 1) {
                html += `<span class="pagination-dots">...</span>`;
            }
            html += `
                <button class="btn btn-outline-primary pagination-btn" data-page="${totalPages}">
                    ${totalPages}
                </button>
            `;
        }
        
        if (page < totalPages) {
            html += `
                <button class="btn btn-outline-primary pagination-btn" data-page="${page + 1}">
                    <span>بعدی</span>
                    <i class="fas fa-chevron-left"></i>
                </button>
            `;
        }
        
        html += `
                </div>
            </div>
        `;
        
        container.innerHTML = html;
        
        setTimeout(() => {
            const buttons = container.querySelectorAll('.pagination-btn');
            buttons.forEach(button => {
                const pageNum = parseInt(button.getAttribute('data-page'));
                if (!isNaN(pageNum)) {
                    button.addEventListener('click', () => {
                        const currentSearch = this.getCurrentSearchValue();
                        loadFunction(pageNum, currentSearch);
                    });
                }
            });
        }, 100);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM لود شد، در حال راه‌اندازی داشبورد...');
    
    setTimeout(() => {
        try {
            window.dashboard = new DashboardManager();
        } catch (error) {
            console.error('خطای بحرانی در راه‌اندازی داشبورد:', error);
            Utils.showToast('خطا در راه‌اندازی سیستم', 'error');
            
            if (error.message.includes('authenticated') || error.message.includes('لاگین')) {
                window.location.href = 'login.html';
            }
        }
    }, 100);
});