const express = require('express');
const router = express.Router();
const pool = require('../db');

router.get('/services', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT id, title, description, price, duration_minutes, category
            FROM services ORDER BY category, id
        `);
        res.json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Ошибка получения услуг' });
    }
});

router.get('/services/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query('SELECT * FROM services WHERE id = $1', [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Услуга не найдена' });
        }
        res.json(result.rows[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Ошибка получения услуги' });
    }
});

router.get('/masters', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT id, full_name, email, phone FROM users WHERE role = 'master' ORDER BY full_name
        `);
        res.json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Ошибка получения мастеров' });
    }
});

router.get('/schedule', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT sm.id, u.full_name AS master_name, sm.day_of_week, sm.start_time, sm.end_time
            FROM schedule_master sm JOIN users u ON sm.master_id = u.id
            ORDER BY sm.day_of_week, sm.master_id
        `);
        res.json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Ошибка получения расписания' });
    }
});

router.get('/appointments', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT a.id, a.client_name, a.client_phone, s.title AS service_name,
                   u.full_name AS master_name, a.appointment_date, a.appointment_time, a.status
            FROM appointments a
            JOIN services s ON a.service_id = s.id
            JOIN users u ON a.master_id = u.id
            ORDER BY a.appointment_date, a.appointment_time
        `);
        res.json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Ошибка получения записей' });
    }
});

router.post('/appointments', async (req, res) => {
    try {
        const { client_name, client_phone, service_id, master_id, appointment_date, appointment_time } = req.body;
        const result = await pool.query(`
            INSERT INTO appointments (client_name, client_phone, service_id, master_id, appointment_date, appointment_time)
            VALUES ($1, $2, $3, $4, $5, $6) RETURNING *
        `, [client_name, client_phone, service_id, master_id, appointment_date, appointment_time]);
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Ошибка создания записи' });
    }
});

router.put('/appointments/:id/cancel', async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query(`UPDATE appointments SET status = 'cancelled' WHERE id = $1 RETURNING *`, [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Запись не найдена' });
        }
        res.json(result.rows[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Ошибка отмены записи' });
    }
});

module.exports = router;