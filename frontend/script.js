const API = 'http://localhost:3000/api';

async function loadServices() {
    const res = await fetch(`${API}/services`);
    const data = await res.json();
    let html = '<table>\n  <tr><th>Услуга</th><th>Описание</th><th>Длительность</th><th>Цена</th></tr>';
    data.forEach(s => {
        html += `<tr>
            <td>${s.title}</td>
            <td>${s.description || '-'}</td>
            <td>${s.duration_minutes} мин</td>
            <td class="price">${s.price} ₽</td>
        </tr>`;
    });
    html += '</table>';
    document.getElementById('services-list').innerHTML = html;
}

async function loadMasters() {
    const res = await fetch(`${API}/masters`);
    const data = await res.json();
    let html = '';
    data.forEach(m => {
        html += `<div class="master-card">
            <h3>${m.full_name}</h3>
            <p>${m.email}</p>
            <p>${m.phone || 'телефон не указан'}</p>
        </div>`;
    });
    document.getElementById('masters-list').innerHTML = html;
}

async function loadSchedule() {
    const res = await fetch(`${API}/schedule`);
    const data = await res.json();
    const days = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
    let html = '<table>\n  <tr><th>Мастер</th><th>День</th><th>Время</th></tr>';
    data.forEach(s => {
        html += `<tr>
            <td>${s.master_name}</td>
            <td>${days[s.day_of_week-1] || 'Неизвестно'}</td>
            <td>${s.start_time} - ${s.end_time}</td>
        </tr>`;
    });
    html += '</table>';
    document.getElementById('schedule-list').innerHTML = html;
}

async function loadAppointments() {
    const res = await fetch(`${API}/appointments`);
    const data = await res.json();
    if (data.length === 0) {
        document.getElementById('appointments-list').innerHTML = '<p>Нет записей</p>';
        return;
    }
    let html = '';
    data.forEach(a => {
        const statusText = a.status === 'active' ? 'Активна' : 'Отменена';
        html += `<div class="appointment-item">
            <div class="appointment-info">
                <strong>${a.client_name}</strong> (${a.client_phone})<br>
                Услуга: ${a.service_name}<br>
                Мастер: ${a.master_name}<br>
                Дата: ${a.appointment_date} в ${a.appointment_time}<br>
                <span class="${a.status === 'cancelled' ? 'status-cancelled' : ''}">${statusText}</span>
            </div>
            ${a.status === 'active' ? `<button class="btn-cancel" onclick="cancelAppointment(${a.id})">Отменить</button>` : ''}
        </div>`;
    });
    document.getElementById('appointments-list').innerHTML = html;
}

// Остальной код без изменений...

async function cancelAppointment(id) {
    if (confirm('Отменить запись?')) {
        await fetch(`${API}/appointments/${id}/cancel`, { method: 'PUT' });
        loadAppointments();
    }
}

async function loadFormSelects() {
    const [services, masters] = await Promise.all([
        fetch(`${API}/services`).then(r => r.json()),
        fetch(`${API}/masters`).then(r => r.json())
    ]);
    const serviceSelect = document.getElementById('service');
    serviceSelect.innerHTML = '<option value="">Выберите услугу</option>';
    services.forEach(s => {
        serviceSelect.innerHTML += `<option value="${s.id}">${s.title} - ${s.price} ₽</option>`;
    });
    const masterSelect = document.getElementById('master');
    masterSelect.innerHTML = '<option value="">Выберите мастера</option>';
    masters.forEach(m => {
        masterSelect.innerHTML += `<option value="${m.id}">${m.full_name}</option>`;
    });
}

document.getElementById('booking-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = {
        client_name: document.getElementById('name').value,
        client_phone: document.getElementById('phone').value,
        service_id: parseInt(document.getElementById('service').value),
        master_id: parseInt(document.getElementById('master').value),
        appointment_date: document.getElementById('date').value,
        appointment_time: document.getElementById('time').value
    };
    const res = await fetch(`${API}/appointments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    });
    if (res.ok) {
        alert('Запись создана!');
        document.getElementById('booking-form').reset();
        loadAppointments();
    } else {
        alert('Ошибка');
    }
});

document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById(btn.dataset.tab).classList.add('active');
        if (btn.dataset.tab === 'services') loadServices();
        if (btn.dataset.tab === 'masters') loadMasters();
        if (btn.dataset.tab === 'schedule') loadSchedule();
        if (btn.dataset.tab === 'appointments') loadAppointments();
        if (btn.dataset.tab === 'booking') loadFormSelects();
    });
});

loadServices();