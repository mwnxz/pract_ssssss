const express = require('express');
const router = express.Router();
const pool = require('../db');

// Регистрация
router.post('/register', async (req, res) => {
    try {
        const { full_name, email, login, password, phone, role } = req.body;

        const checkUser = await pool.query(
            'SELECT id FROM users WHERE login = $1 OR email = $2',
            [login, email]
        );

        if (checkUser.rows.length > 0) {
            return res.status(400).json({ error: 'Пользователь с таким логином или email уже существует' });
        }

        const result = await pool.query(
            `INSERT INTO users (full_name, email, login, password, phone, role) 
             VALUES ($1, $2, $3, $4, $5, $6) 
             RETURNING id, full_name, email, login, phone, role`,
            [full_name, email, login, password, phone, role || 'client']
        );

        res.json({ 
            message: 'Регистрация успешна',
            user: result.rows[0]
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Ошибка регистрации' });
    }
});

// Вход
router.post('/login', async (req, res) => {
    try {
        const { login, password } = req.body;

        const result = await pool.query(
            `SELECT id, full_name, email, login, phone, role 
             FROM users 
             WHERE login = $1 AND password = $2`,
            [login, password]
        );

        const user = result.rows[0];

        if (!user) {
            return res.status(401).json({ message: 'Неверный логин или пароль' });
        }

        res.json({
            message: 'Авторизация успешна',
            user: {
                id: user.id,
                full_name: user.full_name,
                email: user.email,
                login: user.login,
                phone: user.phone,
                role: user.role
            }
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Ошибка авторизации' });
    }
});

module.exports = router;