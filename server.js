require('dotenv').config();
const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Секретные ключи для подписи JWT
const ACCESS_SECRET = 'access_key_123';
const REFRESH_SECRET = 'refresh_key_456';

let users = []; 
let refreshTokens = []; // Хранилище для рефреш-токенов (Пр №9)
let products = [{ id: 1, name: "Базовый товар", price: 1000 }];

// --- АУТЕНТИФИКАЦИЯ ---

// Регистрация: хешируем пароль перед сохранением (Пр №7)
app.post('/api/auth/register', async (req, res) => {
    const { username, password, role } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);
    users.push({ id: Date.now(), username, passwordHash: hashedPassword, role: role || 'user' });
    res.json({ message: "Успешно" });
});

// Вход: проверка пароля и выдача пары токенов (Пр №8, 9)
app.post('/api/auth/login', async (req, res) => {
    const { username, password } = req.body;
    const user = users.find(u => u.username === username);

    if (user && await bcrypt.compare(password, user.passwordHash)) {
        const accessToken = jwt.sign({ id: user.id, name: user.username, role: user.role }, ACCESS_SECRET, { expiresIn: '15m' });
        const refreshToken = jwt.sign({ id: user.id }, REFRESH_SECRET, { expiresIn: '7d' });
        
        refreshTokens.push(refreshToken);
        return res.json({ accessToken, refreshToken });
    }
    res.status(401).json({ error: "Ошибка входа" });
});

// Получение данных о себе из токена (Пр №8)
app.get('/api/auth/me', (req, res) => {
    const token = req.headers.authorization?.split(' ')[1];
    try {
        const payload = jwt.verify(token, ACCESS_SECRET);
        res.json(payload);
    } catch {
        res.status(401).json({ error: "Не авторизован" });
    }
});

// --- ТОВАРЫ И РОЛИ (RBAC) ---

app.get('/api/products', (req, res) => {
    res.json(products);
});

// Добавление: доступно админу и продавцу (Пр №11)
app.post('/api/products', (req, res) => {
    const token = req.headers.authorization?.split(' ')[1];
    try {
        const user = jwt.verify(token, ACCESS_SECRET);
        if (user.role !== 'admin' && user.role !== 'seller') return res.status(403).json({error: "Нет прав"});
        
        const item = { id: Date.now(), ...req.body };
        products.push(item);
        res.json(item);
    } catch { res.sendStatus(401); }
});

// Удаление: только для админа (Пр №11)
app.delete('/api/products/:id', (req, res) => {
    const token = req.headers.authorization?.split(' ')[1];
    try {
        const user = jwt.verify(token, ACCESS_SECRET);
        if (user.role !== 'admin') return res.status(403).json({error: "Запрещено"});
        
        products = products.filter(p => p.id != req.params.id);
        res.json({ success: true });
    } catch { res.sendStatus(401); }
});

app.listen(3000, () => console.log('Сервер: http://localhost:3000'));