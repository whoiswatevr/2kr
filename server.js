const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const SECRET = 'super_secret_key_123';

let users = [];
let products = [
    { id: 1, name: "Игровой ПК", price: 120000, img: "https://items.s1.citilink.ru/1862551_v01_b.jpg" },
    { id: 2, name: "Монитор 144гц", price: 25000, img: "https://items.s1.citilink.ru/1524330_v01_b.jpg" }
];

// Создаем админа при старте (логин: admin, пароль: 123)
(async () => {
    const hash = await bcrypt.hash('123', 10);
    users.push({ id: '1', username: 'admin', passwordHash: hash, role: 'admin', isBanned: false });
})();

// --- АУТЕНТИФИКАЦИЯ ---
app.post('/api/auth/register', async (req, res) => {
    const { username, password, role } = req.body;
    if (users.find(u => u.username === username)) return res.status(400).json({error: "Логин занят"});
    const hash = await bcrypt.hash(password, 10);
    users.push({ id: Date.now(), username, passwordHash: hash, role, isBanned: false });
    res.json({ message: "Регистрация ок" });
});

app.post('/api/auth/login', async (req, res) => {
    const { username, password } = req.body;
    const user = users.find(u => u.username === username);
    if (user && !user.isBanned && await bcrypt.compare(password, user.passwordHash)) {
        const token = jwt.sign({ id: user.id, name: user.username, role: user.role }, SECRET);
        return res.json({ accessToken: token });
    }
    res.status(401).json({ error: user?.isBanned ? "Вы забанены" : "Неверный логин/пароль" });
});

app.get('/api/auth/me', (req, res) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        res.json(jwt.verify(token, SECRET));
    } catch { res.sendStatus(401); }
});

// --- ТОВАРЫ ---
app.get('/api/products', (req, res) => res.json(products));

app.post('/api/products', (req, res) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        const user = jwt.verify(token, SECRET);
        if (user.role !== 'admin' && user.role !== 'seller') return res.sendStatus(403);
        const newP = { id: Date.now(), ...req.body };
        products.push(newP);
        res.json(newP);
    } catch { res.sendStatus(401); }
});

app.delete('/api/products/:id', (req, res) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        const user = jwt.verify(token, SECRET);
        if (user.role !== 'admin') return res.sendStatus(403);
        products = products.filter(p => p.id != req.params.id);
        res.json({ success: true });
    } catch { res.sendStatus(401); }
});

// --- АДМИНКА (ЮЗЕРЫ) ---
app.get('/api/admin/users', (req, res) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        const user = jwt.verify(token, SECRET);
        if (user.role !== 'admin') return res.sendStatus(403);
        res.json(users.map(u => ({ id: u.id, username: u.username, role: u.role, isBanned: u.isBanned })));
    } catch { res.sendStatus(401); }
});

app.post('/api/admin/users/:id/ban', (req, res) => {
    const user = users.find(u => u.id == req.params.id);
    if (user) user.isBanned = !user.isBanned;
    res.json({ success: true });
});

app.listen(3000, () => console.log('Сервер: http://localhost:3000'));