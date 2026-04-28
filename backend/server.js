const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const authRoutes = require('./routes/auth');  // Этот файл существует
const apiRoutes = require('./routes/lessons'); // Переименуйте или создайте

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static('../frontend'));

app.use('/api/auth', authRoutes);
app.use('/api', apiRoutes); // Изменено с lessonsRoutes на apiRoutes

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend', 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Сервер запущен на http://localhost:${PORT}`);
});