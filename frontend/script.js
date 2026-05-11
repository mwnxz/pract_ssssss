const API = 'http://localhost:3000/api';

async function loadServices() {
    const res = await fetch(`${API}/services`);
    const data = await res.json();
    let html = '<table><tr><th>Услуга</th><th>Описание</th><th>Длительность</th><th>Цена</th></tr>';
    data.forEach(s => {
        html += `<tr>
            <td>${s.title}</td>
            <td>${s.description || '-'}</td>
            <td>${s.duration_minutes} мин</td>
            <td class="price">${s.price} руб</td>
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
    let html = '<table>\n   <tr><th>Мастер</th><th>День</th><th>Время</th></tr>';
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
        serviceSelect.innerHTML += `<option value="${s.id}">${s.title} - ${s.price} руб</option>`;
    });
    const masterSelect = document.getElementById('master');
    masterSelect.innerHTML = '<option value="">Выберите мастера</option>';
    masters.forEach(m => {
        masterSelect.innerHTML += `<option value="${m.id}">${m.full_name}</option>`;
    });
}

const bookingForm = document.getElementById('booking-form');
if (bookingForm) {
    bookingForm.addEventListener('submit', async (e) => {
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
}

document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
        btn.classList.add('active');
        const tabId = btn.getAttribute('data-tab');
        const tabDiv = document.getElementById(tabId);
        if (tabDiv) tabDiv.classList.add('active');
        
        if (tabId === 'services') loadServices();
        if (tabId === 'masters') loadMasters();
        if (tabId === 'schedule') loadSchedule();
        if (tabId === 'appointments') loadAppointments();
        if (tabId === 'booking') loadFormSelects();
        if (tabId === 'planner') initPlanner();
    });
});

loadServices();

let salonTasks = [];
let draggedTaskId = null;

function loadSalonTasks() {
    const saved = localStorage.getItem('salonTasks');
    if (saved) {
        salonTasks = JSON.parse(saved);
    } else {
        salonTasks = [
            { id: '1', name: 'Заказать шампуни и маски', type: 'Закупка', date: '2024-01-20', status: 'todo' },
            { id: '2', name: 'Генеральная уборка зала', type: 'Уборка', date: '2024-01-21', status: 'progress' },
            { id: '3', name: 'Пост в Instagram про новинки', type: 'Реклама', date: '2024-01-19', status: 'review' },
            { id: '4', name: 'Курс по ботоксу для волос', type: 'Обучение', date: '2024-01-25', status: 'todo' }
        ];
    }
    renderTaskBoard();
}

function saveSalonTasks() {
    localStorage.setItem('salonTasks', JSON.stringify(salonTasks));
}

function renderTaskBoard() {
    const filterTypeElem = document.getElementById('filterType');
    const searchTaskElem = document.getElementById('searchTask');
    
    let filterType = 'all';
    let searchTerm = '';
    
    if (filterTypeElem) filterType = filterTypeElem.value;
    if (searchTaskElem) searchTerm = searchTaskElem.value.toLowerCase();
    
    let filteredTasks = salonTasks.filter(task => {
        if (filterType !== 'all' && task.type !== filterType) return false;
        if (searchTerm && !task.name.toLowerCase().includes(searchTerm)) return false;
        return true;
    });
    
    const todoList = document.getElementById('todoList');
    const progressList = document.getElementById('progressList');
    const reviewList = document.getElementById('reviewList');
    const doneList = document.getElementById('doneList');
    
    if (todoList) todoList.innerHTML = '';
    if (progressList) progressList.innerHTML = '';
    if (reviewList) reviewList.innerHTML = '';
    if (doneList) doneList.innerHTML = '';
    
    let todoCount = 0, progressCount = 0, reviewCount = 0, doneCount = 0;
    
    filteredTasks.forEach(task => {
        const card = createTaskCard(task);
        if (task.status === 'todo') {
            todoList.appendChild(card);
            todoCount++;
        } else if (task.status === 'progress') {
            progressList.appendChild(card);
            progressCount++;
        } else if (task.status === 'review') {
            reviewList.appendChild(card);
            reviewCount++;
        } else if (task.status === 'done') {
            doneList.appendChild(card);
            doneCount++;
        }
    });
    
    const todoCountSpan = document.getElementById('todoCount');
    const progressCountSpan = document.getElementById('progressCount');
    const reviewCountSpan = document.getElementById('reviewCount');
    const doneCountSpan = document.getElementById('doneCount');
    const taskCounterSpan = document.getElementById('taskCounter');
    
    if (todoCountSpan) todoCountSpan.textContent = todoCount;
    if (progressCountSpan) progressCountSpan.textContent = progressCount;
    if (reviewCountSpan) reviewCountSpan.textContent = reviewCount;
    if (doneCountSpan) doneCountSpan.textContent = doneCount;
    if (taskCounterSpan) taskCounterSpan.textContent = 'Всего задач: ' + salonTasks.length;
}

function createTaskCard(task) {
    const card = document.createElement('div');
    card.className = 'task-card';
    card.setAttribute('data-id', task.id);
    card.setAttribute('draggable', 'true');
    
    card.innerHTML = `
        <div class="task-card-title">${escapeHtml(task.name)}</div>
        <div class="task-card-date">Дата: ${task.date || 'Дата не указана'}</div>
        <div class="task-card-type">${task.type}</div>
        <div class="task-card-actions">
            <button class="edit-task-btn" data-id="${task.id}">Ред.</button>
            <button class="delete-task-btn" data-id="${task.id}">Удал.</button>
        </div>
    `;
    
    card.addEventListener('dragstart', (e) => {
        draggedTaskId = task.id;
        e.dataTransfer.setData('text/plain', task.id);
        card.classList.add('dragging');
    });
    
    card.addEventListener('dragend', () => {
        card.classList.remove('dragging');
        draggedTaskId = null;
        document.querySelectorAll('.task-column').forEach(col => {
            col.classList.remove('drag-over');
        });
    });
    
    const editBtn = card.querySelector('.edit-task-btn');
    editBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        editSalonTask(task.id);
    });
    
    const deleteBtn = card.querySelector('.delete-task-btn');
    deleteBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        deleteSalonTask(task.id);
    });
    
    return card;
}

function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>]/g, function(m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    });
}

function addSalonTask() {
    const nameInput = document.getElementById('taskName');
    const dateInput = document.getElementById('taskDate');
    const typeSelect = document.getElementById('taskType');
    
    if (!nameInput) return;
    
    const name = nameInput.value.trim();
    if (!name) {
        showPlannerNotification('Введите название задачи!', true);
        return;
    }
    
    let date = '';
    if (dateInput && dateInput.value) {
        date = dateInput.value;
    } else {
        const today = new Date();
        date = today.toISOString().split('T')[0];
    }
    
    let type = 'Другое';
    if (typeSelect) type = typeSelect.value;
    
    const newTask = {
        id: Date.now().toString(),
        name: name,
        type: type,
        date: date,
        status: 'todo'
    };
    
    salonTasks.push(newTask);
    saveSalonTasks();
    renderTaskBoard();
    showPlannerNotification('Задача добавлена: ' + name, false);
    
    nameInput.value = '';
    if (dateInput) dateInput.value = '';
}

function editSalonTask(id) {
    const task = salonTasks.find(t => t.id === id);
    if (!task) return;
    
    const newName = prompt('Редактировать задачу:', task.name);
    if (newName && newName.trim()) {
        task.name = newName.trim();
        saveSalonTasks();
        renderTaskBoard();
        showPlannerNotification('Задача обновлена', false);
    }
}

function deleteSalonTask(id) {
    const task = salonTasks.find(t => t.id === id);
    if (task && confirm('Удалить задачу: ' + task.name + '?')) {
        salonTasks = salonTasks.filter(t => t.id !== id);
        saveSalonTasks();
        renderTaskBoard();
        showPlannerNotification('Удалено: ' + task.name, false);
    }
}

function setupTaskDropZones() {
    const columns = document.querySelectorAll('.task-column');
    
    columns.forEach(column => {
        column.addEventListener('dragover', (e) => {
            e.preventDefault();
            column.classList.add('drag-over');
        });
        
        column.addEventListener('dragleave', () => {
            column.classList.remove('drag-over');
        });
        
        column.addEventListener('drop', (e) => {
            e.preventDefault();
            column.classList.remove('drag-over');
            
            let newStatus = column.getAttribute('data-status');
            let taskId = draggedTaskId || e.dataTransfer.getData('text/plain');
            const task = salonTasks.find(t => t.id === taskId);
            
            if (task && task.status !== newStatus) {
                task.status = newStatus;
                saveSalonTasks();
                renderTaskBoard();
                let statusName = '';
                if (newStatus === 'todo') statusName = 'Запланировано';
                else if (newStatus === 'progress') statusName = 'В работе';
                else if (newStatus === 'review') statusName = 'Проверка';
                else statusName = 'Выполнено';
                showPlannerNotification(task.name + ' перемещена в ' + statusName, false);
            }
            draggedTaskId = null;
        });
    });
}

function showPlannerNotification(msg, isError) {
    const notif = document.getElementById('plannerNotification');
    if (notif) {
        notif.innerHTML = '<span>i</span> ' + msg;
        notif.style.background = isError ? '#ffe0e0' : '#f5ede5';
        notif.style.borderLeftColor = isError ? '#d9534f' : '#c9a17b';
        
        setTimeout(() => {
            if (document.getElementById('plannerNotification')) {
                document.getElementById('plannerNotification').innerHTML = '<span>i</span> Перетаскивайте задачи между колонками';
                notif.style.background = '#f5ede5';
                notif.style.borderLeftColor = '#c9a17b';
            }
        }, 2500);
    }
}

function initPlanner() {
    loadSalonTasks();
    setupTaskDropZones();
    
    const plannerForm = document.getElementById('plannerForm');
    if (plannerForm) {
        plannerForm.removeEventListener('submit', plannerForm.submitHandler);
        plannerForm.submitHandler = (e) => {
            e.preventDefault();
            addSalonTask();
        };
        plannerForm.addEventListener('submit', plannerForm.submitHandler);
    }
    
    const filterType = document.getElementById('filterType');
    const searchTask = document.getElementById('searchTask');
    
    if (filterType) {
        filterType.removeEventListener('change', renderTaskBoard);
        filterType.addEventListener('change', () => renderTaskBoard());
    }
    if (searchTask) {
        searchTask.removeEventListener('input', renderTaskBoard);
        searchTask.addEventListener('input', () => renderTaskBoard());
    }
}

if (document.getElementById('planner')) {
    initPlanner();
}