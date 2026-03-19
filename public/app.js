let isLoginMode = false;

function switchMode() {
    isLoginMode = !isLoginMode;
    document.getElementById('form-title').innerText = isLoginMode ? 'Вход' : 'Регистрация';
    document.getElementById('role-input').style.display = isLoginMode ? 'none' : 'block';
}

// Авторизация и регистрация
async function authAction() {
    const username = document.getElementById('login-input').value;
    const password = document.getElementById('pass-input').value;
    const role = document.getElementById('role-input').value;

    const endpoint = isLoginMode ? '/api/auth/login' : '/api/auth/register';
    const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, role })
    });

    const result = await response.json();
    if (isLoginMode && result.accessToken) {
        localStorage.setItem('token', result.accessToken); // Хранение токена (Пр №10)
        location.reload();
    } else {
        alert(result.message || result.error || "Операция выполнена");
    }
}

// Загрузка данных приложения
async function initApp() {
    const token = localStorage.getItem('token');
    if (!token) return;

    // Запрос данных пользователя по токену
    const res = await fetch('/api/auth/me', {
        headers: { 'Authorization': `Bearer ${token}` }
    });
    
    if (res.ok) {
        const user = await res.json();
        document.getElementById('auth-form').className = 'hidden';
        document.getElementById('app-content').classList.remove('hidden');
        document.getElementById('me-name').innerText = user.name;
        document.getElementById('me-role').innerText = user.role;

        // Показ панели управления для персонала
        if (user.role === 'admin' || user.role === 'seller') {
            document.getElementById('admin-panel').classList.remove('hidden');
        }
    }
    loadProducts();
}

async function loadProducts() {
    const res = await fetch('/api/products');
    const items = await res.json();
    const container = document.getElementById('product-list');
    container.innerHTML = '';

    // Получаем текущий токен для проверки прав на удаление
    const token = localStorage.getItem('token');
    let currentUser = null;
    if (token) {
        const meRes = await fetch('/api/auth/me', { headers: { 'Authorization': `Bearer ${token}` } });
        if (meRes.ok) currentUser = await meRes.json();
    }

    items.forEach(item => {
        const div = document.createElement('div');
        div.className = 'product-item';
        div.innerHTML = `<span>${item.name} — ${item.price} руб.</span>`;
        
        // Кнопка удаления только для админа (Пр №11)
        if (currentUser?.role === 'admin') {
            const delBtn = document.createElement('button');
            delBtn.innerText = 'Удалить';
            delBtn.style.width = 'auto';
            delBtn.onclick = () => deleteItem(item.id);
            div.appendChild(delBtn);
        }
        container.appendChild(div);
    });
}

async function createProduct() {
    const name = document.getElementById('new-p-name').value;
    const price = document.getElementById('new-p-price').value;
    await fetch('/api/products', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ name, price })
    });
    loadProducts();
}

async function deleteItem(id) {
    await fetch(`/api/products/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    });
    loadProducts();
}

function logout() {
    localStorage.clear();
    location.reload();
}

initApp();
// Функция запрета ввода минуса, плюса и первого нуля (валидация)
function preventSymbols(e) {
    if (['-', '+', '.', ','].includes(e.key)) {
        e.preventDefault();
    }
    if (e.key === '0' && e.target.value.length === 0) {
        e.preventDefault();
    }
}