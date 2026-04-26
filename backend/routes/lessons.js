const express = require('express');
const router = express.Router();
const pool = require('../db');

// получить услуги
router.get('/services', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                s.id,
                s.title,
                s.description,
                s.price,
                s.duration_minutes,
                u.full_name AS master_name
            FROM services s
            LEFT JOIN users u ON s.master_id = u.id
            ORDER BY s.id
        `);
        res.json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Ошибка получения услуг' });
    }
});

// расписание мастеров получить
router.get('/schedule', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                sm.id,
                u.full_name AS master_name,
                sm.day_of_week,
                sm.start_time,
                sm.end_time
            FROM schedule_master sm
            JOIN users u ON sm.master_id = u.id
            ORDER BY sm.day_of_week, sm.start_time
        `);
        res.json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Ошибка получения расписания' });
    }
});

//получить все записи
router.get('/appointments', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                a.id,
                client.full_name AS client_name,
                master.full_name AS master_name,
                s.title AS service_title,
                a.appointment_date,
                a.appointment_time,
                a.status
            FROM appointments a
            JOIN users client ON a.client_id = client.id
            JOIN users master ON a.master_id = master.id
            JOIN services s ON a.service_id = s.id
            ORDER BY a.appointment_date, a.appointment_time
        `);
        res.json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Ошибка получения записей' });
    }
});

module.exports = router;