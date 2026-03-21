async function auth(isLogin) {
    const username = document.getElementById('u').value;
    const password = document.getElementById('p').value;
    const role = document.getElementById('r').value;

    const res = await fetch(isLogin ? '/api/auth/login' : '/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, role })
    });

    const data = await res.json();
    if (res.ok) {
        if (isLogin) {
            localStorage.setItem('token', data.accessToken);
            location.reload();
        } else alert("Успех! Теперь войдите");
    } else alert(data.error || "Ошибка");
}

async function load() {
    const token = localStorage.getItem('token');
    if (!token) return;

    const meRes = await fetch('/api/auth/me', { headers: { 'Authorization': `Bearer ${token}` } });
    if (!meRes.ok) return;
    const me = await meRes.json();

    document.getElementById('auth-box').style.display = 'none';
    document.getElementById('main-content').classList.remove('hidden');
    document.getElementById('my-name').innerText = me.name;
    document.getElementById('my-role').innerText = me.role;

    if (me.role === 'admin') {
        document.getElementById('admin-panel').classList.remove('hidden');
        renderUsers();
    }
    if (me.role === 'admin' || me.role === 'seller') {
        document.getElementById('seller-panel').classList.remove('hidden');
    }
    loadProducts(me.role);
}

async function loadProducts(role) {
    const res = await fetch('/api/products');
    const data = await res.json();
    const div = document.getElementById('products');
    div.innerHTML = data.map(p => `
        <div class="p-card">
            <img src="${p.img || 'https://via.placeholder.com/150'}">
            <h4>${p.name}</h4>
            <p>${p.price} ₽</p>
            ${role === 'admin' ? `<button class="btn-red" onclick="delProduct(${p.id})">Удалить</button>` : ''}
        </div>`).join('');
}

async function addProduct() {
    const name = document.getElementById('pn').value;
    const price = document.getElementById('pp').value;
    const img = document.getElementById('pi').value;
    await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('token')}` },
        body: JSON.stringify({ name, price, img })
    });
    location.reload();
}

async function delProduct(id) {
    await fetch(`/api/products/${id}`, { 
        method: 'DELETE', 
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } 
    });
    location.reload();
}

async function renderUsers() {
    const res = await fetch('/api/admin/users', { headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } });
    const users = await res.json();
    document.getElementById('users-list').innerHTML = users.filter(u => u.username !== 'admin').map(u => `
        <div class="user-row">
            <span style="${u.isBanned ? 'color:red' : ''}">${u.username} (${u.role})</span>
            <button style="width:auto" onclick="toggleBan('${u.id}')">${u.isBanned ? 'Разбанить' : 'Бан'}</button>
        </div>`).join('');
}

async function toggleBan(id) {
    await fetch(`/api/admin/users/${id}/ban`, { method: 'POST', headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` } });
    renderUsers();
}

function preventSymbols(e) {
    if (['-', '+', '.', ','].includes(e.key)) e.preventDefault();
    if (e.key === '0' && e.target.value.length === 0) e.preventDefault();
}

load();