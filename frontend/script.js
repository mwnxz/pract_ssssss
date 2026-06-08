const API = 'http://localhost:3000/api';

async function loadServices() {
    try {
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
    } catch (error) {
        document.getElementById('services-list').innerHTML = '<p>Ошибка загрузки услуг</p>';
    }
}

async function loadMasters() {
    try {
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
    } catch (error) {
        document.getElementById('masters-list').innerHTML = '<p>Ошибка загрузки мастеров</p>';
    }
}

async function loadSchedule() {
    try {
        const res = await fetch(`${API}/schedule`);
        const data = await res.json();
        const days = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
        let html = '<tr><th>Мастер</th><th>День</th><th>Время</th></tr>';
        data.forEach(s => {
            html += `<tr>
                <td>${s.master_name}</td>
                <td>${days[s.day_of_week-1] || 'Неизвестно'}</td>
                <td>${s.start_time} - ${s.end_time}</td>
            </tr>`;
        });
        html += '</table>';
        document.getElementById('schedule-list').innerHTML = html;
    } catch (error) {
        document.getElementById('schedule-list').innerHTML = '<p>Ошибка загрузки расписания</p>';
    }
}

async function loadAppointments() {
    try {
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
    } catch (error) {
        document.getElementById('appointments-list').innerHTML = '<p>Ошибка загрузки записей</p>';
    }
}

async function cancelAppointment(id) {
    if (confirm('Отменить запись?')) {
        await fetch(`${API}/appointments/${id}/cancel`, { method: 'PUT' });
        loadAppointments();
    }
}

async function loadFormSelects() {
    try {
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
    } catch (error) {
        console.error('Ошибка загрузки форм:', error);
    }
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
        if (tabId === 'bubble') initBubbleTab();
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
const categories = [
    "Аниме", "Корейские дорамы", "Американские фильмы", "Видеоигры", "Исполнители"
];

let allPosts = [];

const animePosts = [
    "Нана", "Токийский гуль", 
    "Магическая битва", "Клинок рассекающий демонов",
    "Атака титанов", "Тетрадь смерти",
    "Ванпанчмен", "Сейлор Мун",
    "Евангелион", "Ходячий замок",
    "Унесённые призраками", "Волейбол",
    "Баскетбол Куроко", "Блич"
];

const kdramaPosts = [
    "Игра в кальмара", "Город скульптур",
    "Дорогой Х", "Мышь",
    "Потомки солнца", "Мой демон",
    "Алые сердца Коре", "Скажи что ты видела",
    "Назад в 18", "Болтун",
    "Легенда синего моря", "Отель дель Луна",
    "Бесполезная ложь", "Королева слёз"
];

const moviePosts = [
    "Дьявол носит Прада", "Дрянные девчонки",
    "Барби", "Оппенгеймер",
    "Начало", "Интерстеллар",
    "Титаник", "Матрица",
    "Бойцовский клуб", "Форрест Гамп",
    "Зелёная книга", "Джокер",
    "16 желаний", "Волк с Уолл-стрит"
];

const gamePosts = [
    "Genshin Impact", "The Legend of Zelda",
    "Cyberpunk 2077", "The Witcher 3",
    "Red Dead Redemption 2", "Elden Ring",
    "Minecraft", "Among Us",
    "Stardew Valley", "Hollow Knight",
    " 5", "Final Fantasy VII",
    "Fornite", "Standoff 2"
];

const artistPosts = [
    "LE SSERAFIM", "Тейлор Свифт",
    "The Weeknd", "Zara Larsson",
    "Оливия Родриго", "DUA LIPA",
    "Ариана Гранде - поп дива", "Эд Ширан",
    "FORTUNA 812", "Sabrina Carpenter",
    "NewJeans", "BTS",
    "STOPBAN", "Монеточка"
];

const categoryImage = {
    "Аниме": "images/anime.jpg",
    "Корейские дорамы": "images/kdrama.jpg",
    "Американские фильмы": "images/movie.jpg",
    "Видеоигры": "images/game.jpg",
    "Исполнители": "images/artist.jpg"
};

for (let i = 0; i < animePosts.length; i++) {
    allPosts.push({
        id: allPosts.length + 1,
        title: animePosts[i],
        category: "Аниме",
        image: categoryImage["Аниме"],
        liked: false
    });
}

for (let i = 0; i < kdramaPosts.length; i++) {
    allPosts.push({
        id: allPosts.length + 1,
        title: kdramaPosts[i],
        category: "Корейские дорамы",
        image: categoryImage["Корейские дорамы"],
        liked: false
    });
}

for (let i = 0; i < moviePosts.length; i++) {
    allPosts.push({
        id: allPosts.length + 1,
        title: moviePosts[i],
        category: "Американские фильмы",
        image: categoryImage["Американские фильмы"],
        liked: false
    });
}

for (let i = 0; i < gamePosts.length; i++) {
    allPosts.push({
        id: allPosts.length + 1,
        title: gamePosts[i],
        category: "Видеоигры",
        image: categoryImage["Видеоигры"],
        liked: false
    });
}

for (let i = 0; i < artistPosts.length; i++) {
    allPosts.push({
        id: allPosts.length + 1,
        title: artistPosts[i],
        category: "Исполнители",
        image: categoryImage["Исполнители"],
        liked: false
    });
}

let userLikes = JSON.parse(localStorage.getItem('bubbleLikes')) || [];
let radicalLevel = parseInt(localStorage.getItem('bubbleRadical')) || 20;
let compareMode = false;
let userB = { likes: [] };

function initBubbleTab() {
    renderBubbleFeed();
    updateRadicalUI();
    attachBubbleEvents();
}

function attachBubbleEvents() {
    const burst = document.getElementById('burstBubbleBtn');
    const random = document.getElementById('randomEventBtn');
    const compare = document.getElementById('compareModeBtn');
    const reset = document.getElementById('resetToCompareBtn');
    const boost = document.getElementById('boostRadicalBtn');
    
    if (burst) burst.onclick = () => burstBubble();
    if (random) random.onclick = () => randomEvent();
    if (compare) compare.onclick = () => toggleCompareMode();
    if (reset) reset.onclick = () => resetNeighbour();
    if (boost) boost.onclick = () => boostRadical();
}

function getFavoriteCategories() {
    const likedPosts = allPosts.filter(p => userLikes.includes(p.id));
    const counts = {};
    likedPosts.forEach(p => counts[p.category] = (counts[p.category] || 0) + 1);
    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    return sorted.slice(0, 2).map(item => item[0]);
}

function renderBubbleFeed() {
    let posts = [...allPosts];
    const favCats = getFavoriteCategories();
    
    if (radicalLevel > 30 && favCats.length > 0) {
        const percent = Math.min(0.85, 0.5 + radicalLevel / 100);
        const keepCount = Math.floor(posts.length * percent);
        
        const likedPosts = posts.filter(p => favCats.includes(p.category));
        const otherPosts = posts.filter(p => !favCats.includes(p.category));
        
        const selectedLiked = likedPosts.slice(0, keepCount);
        const selectedOther = otherPosts.slice(0, posts.length - keepCount);
        
        posts = [...selectedLiked, ...selectedOther];
    }
    
    posts = shuffleArray(posts);
    
    const feed = document.getElementById('bubbleFeed');
    if (!feed) return;
    feed.innerHTML = '';
    
    posts.forEach(post => {
        const isLiked = userLikes.includes(post.id);
        const card = document.createElement('div');
        card.className = 'bubble-post';
        card.innerHTML = `
            <div class="post-img" style="background-image: url(${post.image});"></div>
            <div class="post-content">
                <div class="post-category">${post.category}</div>
                <div class="post-title">${post.title}</div>
                <button class="like-btn ${isLiked ? 'liked' : ''}" data-id="${post.id}">❤️ ${isLiked ? 'Лайкнут' : 'Лайк'}</button>
            </div>
        `;
        const btn = card.querySelector('.like-btn');
        btn.onclick = (e) => {
            e.stopPropagation();
            toggleLike(post.id);
        };
        feed.appendChild(card);
    });
    
    updateAlgoStatus();
    updateRadicalUI();
    if (compareMode) updateCompareUsers();
    saveState();
}

function toggleLike(id) {
    if (userLikes.includes(id)) {
        userLikes = userLikes.filter(i => i !== id);
    } else {
        userLikes.push(id);
        radicalLevel = Math.min(95, radicalLevel + 8);
    }
    renderBubbleFeed();
    saveState();
}

function burstBubble() {
    radicalLevel = 0;
    userLikes = [];
    renderBubbleFeed();
    saveState();
}

function randomEvent() {
    const rand = Math.floor(Math.random() * 3);
    if (rand === 0) {
        radicalLevel = Math.min(95, radicalLevel + 15);
    } else if (rand === 1) {
        radicalLevel = Math.max(0, radicalLevel - 20);
    } else {
        const newId = Date.now();
        allPosts.unshift({
            id: newId,
            title: "Горячая новинка: обсуждение нового трейлера!",
            category: "Американские фильмы",
            image: categoryImage["Американские фильмы"],
            liked: false
        });
    }
    renderBubbleFeed();
    saveState();
}

function toggleCompareMode() {
    compareMode = !compareMode;
    const compareDiv = document.getElementById('compareView');
    if (compareDiv) compareDiv.style.display = compareMode ? 'flex' : 'none';
    if (compareMode) {
        if (userB.likes.length === 0) {
            const ids = allPosts.map(p => p.id);
            userB.likes = shuffleArray([...ids]).slice(0, 15);
        }
        updateCompareUsers();
    }
}

function updateCompareUsers() {
    const userACats = getFavoriteCategories();
    
    const likedPostsB = allPosts.filter(p => userB.likes.includes(p.id));
    const countsB = {};
    likedPostsB.forEach(p => countsB[p.category] = (countsB[p.category] || 0) + 1);
    const sortedB = Object.entries(countsB).sort((a, b) => b[1] - a[1]);
    const userBCats = sortedB.slice(0, 2).map(item => item[0]);
    
    const userADiv = document.getElementById('userAInterests');
    const userBDiv = document.getElementById('userBInterests');
    if (userADiv) userADiv.innerHTML = userACats.map(c => `<span>${c}</span>`).join('') || '<span>нет лайков</span>';
    if (userBDiv) userBDiv.innerHTML = userBCats.map(c => `<span>${c}</span>`).join('') || '<span>нет лайков</span>';
}

function resetNeighbour() {
    const ids = allPosts.map(p => p.id);
    userB.likes = shuffleArray([...ids]).slice(0, 12);
    updateCompareUsers();
}

function boostRadical() {
    radicalLevel = Math.min(100, radicalLevel + 20);
    renderBubbleFeed();
    saveState();
}

function updateRadicalUI() {
    const progress = document.getElementById('radicalProgress');
    const percent = document.getElementById('radicalPercent');
    const label = document.getElementById('bubbleModeLabel');
    if (progress) progress.value = radicalLevel;
    if (percent) percent.innerText = radicalLevel + '%';
    if (label) {
        if (radicalLevel > 70) label.innerText = 'жесткий пузырь';
        else if (radicalLevel > 30) label.innerText = 'умеренный пузырь';
        else label.innerText = 'открытый мир';
    }
}

function updateAlgoStatus() {
    const status = document.getElementById('algoStatus');
    if (status) {
        const favCats = getFavoriteCategories();
        if (radicalLevel > 70) {
            status.innerText = `показываем 85% ${favCats.join(', ')}`;
        } else if (radicalLevel > 30) {
            status.innerText = `показываем 70% любимых категорий`;
        } else {
            status.innerText = `показываем всё разнообразие`;
        }
    }
}

function saveState() {
    localStorage.setItem('bubbleLikes', JSON.stringify(userLikes));
    localStorage.setItem('bubbleRadical', radicalLevel);
}

function shuffleArray(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

document.querySelectorAll('.tab-btn').forEach(btn => {
    if (btn.getAttribute('data-tab') === 'bubble') {
        btn.addEventListener('click', () => {
            setTimeout(() => {
                if (document.getElementById('bubble').classList.contains('active')) {
                    initBubbleTab();
                }
            }, 50);
        });
    }
});

if (document.getElementById('bubble') && document.getElementById('bubble').classList.contains('active')) {
    initBubbleTab();
}