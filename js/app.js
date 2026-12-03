const WeatherCard = {
    props: ['day', 'tempC', 'description', 'icon'],
    data() {
        return {
            showFahrenheit: false
        };
    },
    computed: {
        // Похідне значення: температура у Фаренгейтах
        tempF() {
            return Math.round(this.tempC * 9 / 5 + 32);
        },
        // Похідне значення: клас кольору температури зі style.css
        tempColorClass() {
            if (this.tempC >= 25) return 'temp-hot';
            if (this.tempC >= 18) return 'temp-warm';
            return 'temp-cold';
        }
    },
    methods: {
        toggleFahrenheit() {
            this.showFahrenheit = !this.showFahrenheit;
        }
    },
    template: `
        <article :class="['card', { cold: tempC < 0 }]" @click="toggleFahrenheit" style="cursor: pointer;" title="Натисніть, щоб показати/сховати °F">
            <h3>{{ day }}</h3>
            <p>
                <span :class="['temp', tempColorClass]">
                    {{ tempC > 0 ? '+' + tempC : tempC }}°C
                    <span v-if="showFahrenheit"> ({{ tempF }}°F)</span>
                </span>
                {{ description }}
            </p>
            <img :src="'assets/img/' + icon" :alt="'Іконка: ' + description">
        </article>
    `
};

const vueApp = Vue.createApp({
    components: {
        WeatherCard
    },
    data() {
        return {
            forecastData: [
                { id: 1, day: 'Пн', tempC: 20, description: 'ясно', icon: 'sun.svg' },
                { id: 2, day: 'Вт', tempC: 18, description: 'хмарно', icon: 'cloud.svg' },
                { id: 3, day: 'Ср', tempC: 16, description: 'дощ', icon: 'rain.svg' },
                { id: 4, day: 'Чт', tempC: 17, description: 'хмарно', icon: 'cloud.svg' },
                { id: 5, day: 'Пт', tempC: -2, description: 'мороз', icon: 'cloud.svg' },
                { id: 6, day: 'Сб', tempC: 30, description: 'сонячно', icon: 'sun.svg' },
                { id: 7, day: 'Нд', tempC: -5, description: 'сніг', icon: 'snow.svg' }
            ]
        };
    },
    computed: {
        avgTemp() {
            if (this.forecastData.length === 0) return 0;
            const sum = this.forecastData.reduce((acc, item) => acc + item.tempC, 0);
            return Math.round(sum / this.forecastData.length);
        }
    }
}).mount('#forecast');

// 1. Вибираємо форму та інші елементи
const weatherForm = document.querySelector('#weather-form');
const tempInput = document.querySelector('#temp-input');
const warmestBtn = document.querySelector('#warmest-day-btn');
const warmestResult = document.querySelector('#warmest-day-result');

// 2. Додаткова валідація на подію 'input' (Крок 8)
tempInput.addEventListener('input', () => {
    const tempValue = Number(tempInput.value);
    // Перевіряємо, чи температура в межах від -50 до +50
    if (tempInput.value !== '' && (tempValue < -50 || tempValue > 50)) {
        tempInput.setCustomValidity('Температура поза реалістичним діапазоном (-50...50)');
    } else {
        tempInput.setCustomValidity(''); // Скидаємо помилку, якщо все добре
    }
});


// 3. Обробка надсилання форми (подія 'submit')
weatherForm.addEventListener('submit', (event) => {
    event.preventDefault();

    const day = document.querySelector('#day-input').value.trim();
    const tempC = Number(tempInput.value);
    const description = document.querySelector('#desc-input').value.trim();

    // Автоматично підбираємо іконку залежно від введеного опису
    let autoIcon = 'sun.svg'; // за замовчуванням
    const descLower = description.toLowerCase();

    if (descLower === 'ясно' || descLower === 'сонячно') {
        autoIcon = 'sun.svg';
    } else if (descLower === 'хмарно' || descLower === 'мороз') {
        autoIcon = 'cloud.svg';
    } else if (descLower === 'дощ') {
        autoIcon = 'rain.svg';
    } else if (descLower === 'сніг') {
        autoIcon = 'snow.svg';
    }

    const newForecast = {
        day: day,
        tempC: tempC,
        description: description,
        icon: autoIcon // передаємо автоматично підібрану іконку
    };

    vueApp.forecastData.push({ id: Date.now(), ...newForecast });
    weatherForm.reset();
});

// 4. Друга подія варіанта 1: клік по кнопці «Найтепліший день»
warmestBtn.addEventListener('click', () => {
    if (vueApp.forecastData.length === 0) return;

    // Знаходимо об'єкт із максимальною температурою
    let warmest = vueApp.forecastData[0];
    for (const item of vueApp.forecastData) {
        if (item.tempC > warmest.tempC) {
            warmest = item;
        }
    }

    // Виводимо результат у окремий елемент
    warmestResult.textContent = `Найтепліший день: ${warmest.day} (${warmest.tempC}°C, ${warmest.description})`;
});

// 1. Знаходимо необхідні елементи на сторінці
const loadApiBtn = document.querySelector('#load-api-btn');
const loadingStatus = document.querySelector('#loading-status');
const errorStatus = document.querySelector('#error-status');

// 2. URL для Варіанта 1 (Київ, поточна температура, код погоди та час)[cite: 21]
const API_URL = 'https://api.open-meteo.com/v1/forecast?latitude=50.45&longitude=30.52&current=temperature_2m,weather_code&timezone=auto';

// 3. Об'єкт-словник для перетворення числового коду погоди у текст[cite: 21]
const weatherCodesMap = {
    0: 'ясно',
    1: 'ясно',
    2: 'хмарно',
    3: 'хмарно',
    45: 'туман',
    48: 'туман',
    51: 'дощ',
    61: 'дощ',
    71: 'сніг',
    95: 'гроза'
};

// 4. Головна асинхронна функція для отримання даних[cite: 20]
async function loadData() {
    // Показуємо стан завантаження, ховаємо попередні помилки, блокуємо кнопку[cite: 20]
    loadingStatus.style.display = 'block';
    errorStatus.style.display = 'none';
    loadApiBtn.disabled = true;

    try {
        // Виконуємо запит на сервер і чекаємо на відповідь[cite: 20]
        const response = await fetch(API_URL);

        // Перевіряємо HTTP-статус (якщо 404 або 500 - кидаємо помилку)[cite: 20]
        if (!response.ok) {
            throw new Error(`Помилка сервера: ${response.status}`);
        }

        // Розбираємо JSON-відповідь[cite: 20]
        const data = await response.json();
        console.log('Дані з API:', data); // виводимо в консоль для перевірки[cite: 20]

        // Витягуємо температуру, код погоди та час[cite: 21]
        const currentTemp = data.current.temperature_2m;
        const code = data.current.weather_code;
        updateWeatherAnimation(code);
        const timeString = data.current.time;

        // Форматуємо час, щоб залишити тільки години та хвилини (наприклад, 23:00)
        const dateObj = new Date(timeString);
        const formattedTime = dateObj.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });

        // Отримуємо текстовий опис погоди зі словника (або 'хмарно' за замовчуванням)[cite: 21]
        const desc = weatherCodesMap[code] || 'хмарно';

        // Автоматично підбираємо відповідну іконку
        let autoIcon = 'cloud.svg';
        if (desc === 'ясно') autoIcon = 'sun.svg';
        else if (desc === 'дощ' || desc === 'гроза') autoIcon = 'rain.svg';
        else if (desc === 'сніг') autoIcon = 'snow.svg';

        // Формуємо масив з одним об'єктом для рендеру
        const apiForecast = [{
            day: `Зараз (${formattedTime})`,
            tempC: Math.round(currentTemp),
            description: desc,
            icon: autoIcon
        }];

        vueApp.forecastData = [{ id: Date.now(), ...apiForecast[0] }];

    } catch (error) {
        // Перехоплюємо помилки мережі (офлайн) або наші власні помилки статусу[cite: 20]
        console.error('Сталася помилка:', error);

        // Виводимо конкретне повідомлення згідно з Варіантом 1[cite: 21]
        errorStatus.textContent = 'Не вдалося отримати прогноз погоди';
        errorStatus.style.display = 'block';
    } finally {
        // Вимикаємо стан завантаження і розблоковуємо кнопку незалежно від результату[cite: 20]
        loadingStatus.style.display = 'none';
        loadApiBtn.disabled = false;
    }
}

// 5. Прив'язуємо клік по кнопці до запуску функції[cite: 20]
loadApiBtn.addEventListener('click', loadData);


// КОД ДЛЯ 11-Ї ПРАКТИЧНОЇ (localStorage / IndexedDB)
const LS_CITIES_KEY = 'savedCities';
const LS_MIGRATED_KEY = 'citiesMigrated';
const DB_NAME = 'WeatherDB';
const DB_VERSION = 1;
const STORE_NAME = 'cities';

const cityForm = document.querySelector('#city-form');
const savedCitiesList = document.querySelector('#saved-cities-list');
const dbErrorEl = document.querySelector('#db-error');

// --- Крок 2: Робота з localStorage (із захистом try/catch) ---
function saveToLocalStorage(items) {
    localStorage.setItem(LS_CITIES_KEY, JSON.stringify(items));
}

function loadFromLocalStorage() {
    try {
        const raw = localStorage.getItem(LS_CITIES_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch (error) {
        console.error('Пошкоджені дані в localStorage:', error);
        return [];
    }
}

// --- Крок 5–6: Відкриття IndexedDB та створення сховища "cities" ---
function openDB() {
    return new Promise((resolve, reject) => {
        if (!window.indexedDB) {
            reject(new Error('IndexedDB не підтримується вашим браузером'));
            return;
        }
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = (event) => {
            const db = event.target.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME, { keyPath: 'id' });
            }
        };

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

// --- Крок 7: CRUD-функції для IndexedDB ---
// Додавання або оновлення міста (put)
async function saveCity(city) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(city);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
}

// Отримання всіх збережених міст (getAll)
async function getAllCities() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const request = tx.objectStore(STORE_NAME).getAll();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

// Видалення міста за id (delete)
async function deleteCity(id) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
}

// --- Крок 8: Одноразова міграція з localStorage в IndexedDB ---
async function migrateFromLocalStorage() {
    if (localStorage.getItem(LS_MIGRATED_KEY) === 'true') {
        return;
    }

    const existingInDB = await getAllCities();
    let lsCities = loadFromLocalStorage();

    // Якщо localStorage порожній на першому запуску — додаємо Київ для демонстрації
    if (lsCities.length === 0 && existingInDB.length === 0) {
        lsCities = [{
            id: 1,
            name: 'Київ',
            lat: 50.45,
            lon: 30.52,
            temperature: null,
            weatherCode: null,
            time: null
        }];
        saveToLocalStorage(lsCities);
    }

    if (existingInDB.length === 0 && lsCities.length > 0) {
        for (const city of lsCities) {
            await saveCity(city);
        }
        localStorage.setItem(LS_MIGRATED_KEY, 'true');
        console.log('Міграцію з localStorage в IndexedDB виконано успішно.');
    }
}

// --- Отримання свіжого прогнозу для конкретного міста через Open-Meteo ---
async function fetchCityWeather(city) {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}&current=temperature_2m,weather_code&timezone=auto`;
    try {
        const response = await fetch(url);
        if (!response.ok) return city;
        const data = await response.json();

        const updatedCity = {
            ...city,
            temperature: Math.round(data.current.temperature_2m),
            weatherCode: data.current.weather_code,
            time: data.current.time
        };
        await saveCity(updatedCity);
        return updatedCity;
    } catch (error) {
        console.warn(`Не вдалося оновити погоду для ${city.name}:`, error);
        return city;
    }
}

// --- Крок 9: Рендер списку збережених міст із IndexedDB ---
async function renderSavedCities() {
    const cities = await getAllCities();
    savedCitiesList.innerHTML = '';

    if (cities.length === 0) {
        savedCitiesList.innerHTML = '<p>Список збережених міст порожній.</p>';
        return;
    }

    for (const city of cities) {
        const card = document.createElement('article');
        card.className = 'card';

        const desc = city.weatherCode !== null ? (weatherCodesMap[city.weatherCode] || 'хмарно') : 'очікування...';
        const tempText = city.temperature !== null
            ? `${city.temperature > 0 ? '+' : ''}${city.temperature}°C`
            : '—';
        const timeText = city.time
            ? new Date(city.time).toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' })
            : 'немає даних';

        card.innerHTML = `
            <h3>${city.name}</h3>
            <p class="temp temp-cold">${tempText}</p>
            <p>${desc}</p>
            <p style="font-size: 12px; color: #64748b; margin-top: 6px;">Оновлено: ${timeText}</p>
            <button type="button" class="delete-city-btn" style="margin-top: 10px; cursor: pointer;">Видалити</button>
        `;

        card.querySelector('.delete-city-btn').addEventListener('click', async () => {
            await deleteCity(city.id);
            const remaining = await getAllCities();
            saveToLocalStorage(remaining); // синхронізуємо з localStorage
            await renderSavedCities();
        });

        savedCitiesList.append(card);
    }
}

// --- Крок 3 і 9: Додавання нового міста з перевіркою через Geocoding API ---
cityForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const inputName = document.querySelector('#city-name').value.trim();
    dbErrorEl.style.display = 'none';

    try {
        // 1. Шукаємо реальне місто через Open-Meteo Geocoding API
        const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(inputName)}&count=1&language=uk&format=json`;
        const geoResponse = await fetch(geoUrl);
        if (!geoResponse.ok) {
            throw new Error('Помилка сервісу пошуку міст');
        }
        const geoData = await geoResponse.json();

        // Якщо місто не існує — зупиняємо додавання
        if (!geoData.results || geoData.results.length === 0) {
            dbErrorEl.textContent = `Місто «${inputName}» не знайдено. Перевірте правильність назви.`;
            dbErrorEl.style.display = 'block';
            return;
        }

        const found = geoData.results[0];

        // 2. Перевіряємо, чи це місто вже є в IndexedDB
        const existingCities = await getAllCities();
        const isDuplicate = existingCities.some(
            (c) => c.name.toLowerCase() === found.name.toLowerCase()
        );
        if (isDuplicate) {
            dbErrorEl.textContent = `Місто «${found.name}» уже є у списку збережених.`;
            dbErrorEl.style.display = 'block';
            return;
        }

        // 3. Зберігаємо реальне місто з точними координатами
        const newCity = {
            id: Date.now(),
            name: found.name,
            lat: found.latitude,
            lon: found.longitude,
            temperature: null,
            weatherCode: null,
            time: null
        };

        await saveCity(newCity);
        const allCities = await getAllCities();
        saveToLocalStorage(allCities);
        await renderSavedCities();

        // Одразу підтягуємо свіжу погоду для доданого міста
        await fetchCityWeather(newCity);
        await renderSavedCities();
        cityForm.reset();
    } catch (error) {
        console.error('Помилка збереження міста:', error);
        dbErrorEl.textContent = 'Не вдалося перевірити або зберегти місто (перевірте інтернет-з’єднання).';
        dbErrorEl.style.display = 'block';
    }
});

// --- Ініціалізація при завантаженні сторінки (Кроки 8, 9, 11) ---
async function initSavedCities() {
    try {
        await migrateFromLocalStorage();
        // 1. Одразу показуємо збережені міста з IndexedDB
        await renderSavedCities();

        // 2. У фоні підтягуємо свіжий fetch для кожного міста і перемальовуємо
        const cities = await getAllCities();
        for (const city of cities) {
            await fetchCityWeather(city);
        }
        await renderSavedCities();
    } catch (error) {
        console.error('Помилка відкриття IndexedDB:', error);
        dbErrorEl.textContent = 'Локальна база даних IndexedDB недоступна (можливо, увімкнено приватний режим).';
        dbErrorEl.style.display = 'block';
    }
}

initSavedCities();

// КОД ДЛЯ 12-Ї ПРАКТИЧНОЇ РОБОТИ (Canvas API + requestAnimationFrame)

// Крок 3: Отримуємо елемент <canvas> та 2D-контекст
const weatherCanvas = document.querySelector('#weather-canvas');
const ctx = weatherCanvas.getContext('2d');
const canvasLabel = document.querySelector('#canvas-weather-label');
const toggleAnimBtn = document.querySelector('#toggle-anim-btn');

// Стан анімації
let currentWeatherCode = 0; // за замовчуванням ясно
let animationId = null;
let isAnimating = true;
let sunAngle = 0;
let cloudOffset = 0;

// Генеруємо частинки для дощу та снігу
const particles = Array.from({ length: 28 }, () => ({
    x: Math.random() * weatherCanvas.width,
    y: Math.random() * weatherCanvas.height,
    speed: 1.5 + Math.random() * 2.5,
    length: 8 + Math.random() * 6
}));

// Визначаємо тип анімації за реальним weatherCode з Open-Meteo
function getWeatherType(code) {
    if (code === 0 || code === 1) return 'sun';
    if (code === 51 || code === 61 || code === 95) return 'rain';
    if (code === 71) return 'snow';
    return 'cloud'; // 2, 3, 45, 48 або інші хмарні стани
}

// Малювання сонця, що обертається (із save/restore)
function drawSun() {
    const cx = weatherCanvas.width / 2;
    const cy = weatherCanvas.height / 2;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(sunAngle);

    // Промені сонця
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 4;
    for (let i = 0; i < 12; i++) {
        ctx.rotate((Math.PI * 2) / 12);
        ctx.beginPath();
        ctx.moveTo(34, 0);
        ctx.lineTo(48, 0);
        ctx.stroke();
    }

    // Коло сонця
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fillStyle = '#fbbf24';
    ctx.fill();
    ctx.restore();

    sunAngle += 0.015;
}

// Малювання хмари, що плавно рухається
function drawCloud(x, y, color = '#94a3b8') {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.arc(x + 22, y - 10, 26, 0, Math.PI * 2);
    ctx.arc(x + 48, y, 22, 0, Math.PI * 2);
    ctx.fillRect(x, y, 48, 22);
    ctx.fill();
    ctx.restore();
}

// Малювання крапель дощу, що падають
function drawRain() {
    drawCloud(weatherCanvas.width / 2 - 24, 48, '#64748b');

    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 2;
    for (const drop of particles) {
        ctx.beginPath();
        ctx.moveTo(drop.x, drop.y);
        ctx.lineTo(drop.x - 2, drop.y + drop.length);
        ctx.stroke();

        drop.y += drop.speed + 2;
        if (drop.y > weatherCanvas.height) {
            drop.y = 55;
            drop.x = Math.random() * weatherCanvas.width;
        }
    }
}

// Малювання сніжинок, що падають
function drawSnow() {
    drawCloud(weatherCanvas.width / 2 - 24, 48, '#94a3b8');

    ctx.fillStyle = '#ffffff';
    for (const flake of particles) {
        ctx.beginPath();
        ctx.arc(flake.x, flake.y, 3, 0, Math.PI * 2);
        ctx.fill();

        flake.y += flake.speed * 0.6;
        flake.x += Math.sin(flake.y * 0.05) * 0.7;
        if (flake.y > weatherCanvas.height) {
            flake.y = 55;
            flake.x = Math.random() * weatherCanvas.width;
        }
    }
}

// Крок 5: Головний цикл анімації через requestAnimationFrame
function animateWeather() {
    // Обов'язкове очищення кадру
    ctx.clearRect(0, 0, weatherCanvas.width, weatherCanvas.height);

    const type = getWeatherType(currentWeatherCode);

    if (type === 'sun') {
        drawSun();
    } else if (type === 'rain') {
        drawRain();
    } else if (type === 'snow') {
        drawSnow();
    } else {
        // Плавний рух хмари вліво-вправо
        const x = weatherCanvas.width / 2 - 24 + Math.sin(cloudOffset) * 18;
        drawCloud(x, 85, '#64748b');
        cloudOffset += 0.025;
    }

    if (isAnimating) {
        animationId = requestAnimationFrame(animateWeather);
    }
}

// Крок 4 і 6: Оновлення анімації за реальним weatherCode
function updateWeatherAnimation(code) {
    currentWeatherCode = code;
    const desc = weatherCodesMap[code] || 'хмарно';
    canvasLabel.textContent = `Анімація для weatherCode=${code} (${desc})`;
}

// Крок 7 і 8: Керування Старт/Пауза з коректним cancelAnimationFrame
toggleAnimBtn.addEventListener('click', () => {
    if (isAnimating) {
        isAnimating = false;
        cancelAnimationFrame(animationId);
        toggleAnimBtn.textContent = 'Відновити анімацію';
    } else {
        isAnimating = true;
        toggleAnimBtn.textContent = 'Пауза анімації';
        animateWeather();
    }
});

// Ініціалізація: беремо останній збережений weatherCode з IndexedDB (Практична №11)
async function initWeatherCanvas() {
    try {
        const cities = await getAllCities();
        if (cities.length > 0 && cities[0].weatherCode !== null) {
            updateWeatherAnimation(cities[0].weatherCode);
        } else {
            updateWeatherAnimation(0);
        }
    } catch {
        updateWeatherAnimation(0);
    }
    animateWeather();
}

initWeatherCanvas();

// КОД ДЛЯ 13-Ї ПРАКТИЧНОЇ РОБОТИ (SPA та клієнтська маршрутизація)
// Крок 1: Обрано hash-based роутинг (location.hash + hashchange),
// оскільки він працює без налаштування сервера і не ламається при F5.

const appContainer = document.querySelector('#app');
const LS_LAST_CITY_KEY = 'lastSelectedCityId';

// Крок 5: View-функція для головної сторінки «/»
// Показує поточний прогноз для останнього обраного міста (fetch, практикум 9)
async function renderHomeView() {
    appContainer.innerHTML = '<h2>Головна (SPA): Поточний прогноз</h2><p>Завантаження даних...</p>';

    try {
        const cities = await getAllCities();
        if (cities.length === 0) {
            appContainer.innerHTML = `
                <h2>Головна (SPA)</h2>
                <p>Немає збережених міст. Перейдіть на сторінку <a href="/cities" data-link>Збережені міста</a> або додайте місто нижче.</p>
            `;
            return;
        }

        // Шукаємо останнє обране місто або беремо перше зі списку
        const lastId = Number(localStorage.getItem(LS_LAST_CITY_KEY));
        const targetCity = cities.find((c) => c.id === lastId) || cities[0];

        // Підтягуємо свіжий прогноз через fetch (практикум 9/11)
        const updated = await fetchCityWeather(targetCity);
        const desc = updated.weatherCode !== null ? (weatherCodesMap[updated.weatherCode] || 'хмарно') : 'немає даних';
        const tempText = updated.temperature !== null
            ? `${updated.temperature > 0 ? '+' : ''}${updated.temperature}°C`
            : '—';
        const timeText = updated.time
            ? new Date(updated.time).toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' })
            : 'невідомо';

        appContainer.innerHTML = `
            <h2>Останнє обране місто: ${updated.name}</h2>
            <p style="font-size: 32px; font-weight: bold; color: #0369a1; margin: 10px 0;">${tempText}, ${desc}</p>
            <p>Координати: ${updated.lat}, ${updated.lon} | Оновлено: ${timeText}</p>
            <div style="margin-top: 14px; display: flex; gap: 12px;">
                <a href="/cities" data-link style="font-weight: bold;">Усі збережені міста →</a>
                <a href="/cities/${updated.id}" data-link style="font-weight: bold;">Детальніше про ${updated.name} →</a>
            </div>
        `;
    } catch (error) {
        console.error('Помилка рендеру головної сторінки:', error);
        appContainer.innerHTML = '<h2>Головна (SPA)</h2><p style="color: #b91c1c;">Не вдалося завантажити прогноз.</p>';
    }
}

// Крок 5: View-функція для списку міст «/cities» (дані з IndexedDB, практикум 11)
async function renderCitiesView() {
    appContainer.innerHTML = '<h2>Збережені міста (SPA)</h2><p>Читання з IndexedDB...</p>';

    try {
        const cities = await getAllCities();
        if (cities.length === 0) {
            appContainer.innerHTML = '<h2>Збережені міста (SPA)</h2><p>Сховище "cities" порожнє.</p>';
            return;
        }

        const cardsHtml = cities.map((city) => {
            const desc = city.weatherCode !== null ? (weatherCodesMap[city.weatherCode] || 'хмарно') : 'очікування...';
            const tempText = city.temperature !== null
                ? `${city.temperature > 0 ? '+' : ''}${city.temperature}°C`
                : '—';
            return `
                <article class="card">
                    <h3>${city.name}</h3>
                    <p class="temp temp-cold">${tempText}</p>
                    <p>${desc}</p>
                    <a href="/cities/${city.id}" data-link style="display: inline-block; margin-top: 10px; font-weight: bold;">
                        Детальний прогноз →
                    </a>
                </article>
            `;
        }).join('');

        appContainer.innerHTML = `
            <h2>Збережені міста зі сховища IndexedDB ("cities")</h2>
            <div class="cards">${cardsHtml}</div>
            <p style="margin-top: 16px;"><a href="/" data-link>← На головну</a></p>
        `;
    } catch (error) {
        console.error('Помилка читання міст:', error);
        appContainer.innerHTML = '<h2>Збережені міста</h2><p style="color: #b91c1c;">Помилка доступу до IndexedDB.</p>';
    }
}

// Крок 8: View-функція для сторінки деталей «/cities/:id»
async function renderCityDetailView(params) {
    appContainer.innerHTML = '<h2>Завантаження прогнозу міста...</h2>';

    try {
        const cities = await getAllCities();
        const cityId = Number(params.id);
        const city = cities.find((c) => c.id === cityId);

        if (!city) {
            renderNotFoundView();
            return;
        }

        // Запам'ятовуємо як останнє обране місто для маршруту «/»
        localStorage.setItem(LS_LAST_CITY_KEY, String(city.id));

        // Отримуємо свіжий прогноз за координатами міста
        const updated = await fetchCityWeather(city);
        const desc = updated.weatherCode !== null ? (weatherCodesMap[updated.weatherCode] || 'хмарно') : 'немає даних';
        const tempText = updated.temperature !== null
            ? `${updated.temperature > 0 ? '+' : ''}${updated.temperature}°C`
            : '—';
        const timeText = updated.time
            ? new Date(updated.time).toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' })
            : 'невідомо';

        // Оновлюємо також Canvas-анімацію з 12-ї практичної під це місто
        if (updated.weatherCode !== null && typeof updateWeatherAnimation === 'function') {
            updateWeatherAnimation(updated.weatherCode);
        }

        appContainer.innerHTML = `
            <h2>Детальний прогноз: ${updated.name}</h2>
            <p><strong>ID у IndexedDB:</strong> ${updated.id}</p>
            <p><strong>Координати:</strong> lat ${updated.lat}, lon ${updated.lon}</p>
            <p style="font-size: 36px; font-weight: bold; color: #0369a1; margin: 12px 0;">${tempText} (${desc})</p>
            <p><strong>Останнє оновлення:</strong> ${timeText}</p>
            <div style="margin-top: 16px; display: flex; gap: 14px;">
                <a href="/cities" data-link style="font-weight: bold;">← До списку міст</a>
                <a href="/" data-link style="font-weight: bold;">На головну</a>
            </div>
        `;
    } catch (error) {
        console.error('Помилка сторінки деталей:', error);
        appContainer.innerHTML = '<h2>Помилка</h2><p style="color: #b91c1c;">Не вдалося завантажити деталі міста.</p>';
    }
}

// Крок 9: Сторінка 404 для неіснуючого маршруту
function renderNotFoundView() {
    appContainer.innerHTML = `
        <h2 style="color: #b91c1c;">404 — Сторінку не знайдено</h2>
        <p>Запитаний маршрут не існує в застосунку.</p>
        <p><a href="/" data-link style="font-weight: bold;">← Повернутися на головну</a></p>
    `;
}

// Крок 3 і 11: Таблиця маршрутів SPA (Варіант 1: /, /cities, /cities/:id)
const routes = [
    { path: '/', view: renderHomeView },
    { path: '/cities', view: renderCitiesView },
    { path: '/cities/:id', view: renderCityDetailView }
];

// Крок 4: Зіставлення поточного шляху з патернами маршрутів і витяг параметрів (:id)
function matchRoute(path) {
    const pathParts = path.split('/').filter(Boolean);

    for (const route of routes) {
        const routeParts = route.path.split('/').filter(Boolean);
        if (routeParts.length !== pathParts.length) continue;

        const params = {};
        const isMatch = routeParts.every((part, i) => {
            if (part.startsWith(':')) {
                params[part.slice(1)] = pathParts[i];
                return true;
            }
            return part === pathParts[i];
        });

        if (isMatch) {
            return { view: route.view, params };
        }
    }
    return null;
}

// Головна функція рендеру поточного маршруту
function router() {
    const rawHash = location.hash.slice(1); // прибираємо '#'
    // Ігноруємо звичайні якірні переходи на секції (наприклад, #forecast)
    if (rawHash && !rawHash.startsWith('/')) {
        return;
    }

    const path = rawHash || '/';
    const matched = matchRoute(path);

    if (matched) {
        matched.view(matched.params);
    } else {
        renderNotFoundView();
    }
}

// Крок 6: Програмна навігація без перезавантаження сторінки
function navigate(path) {
    location.hash = '#' + path;
}

// Перехоплення кліків по всіх внутрішніх посиланнях із data-link
document.addEventListener('click', (event) => {
    const link = event.target.closest('a[data-link]');
    if (!link) return;
    event.preventDefault();
    navigate(link.getAttribute('href'));
});

// Крок 7: Обробка зміни хеша (включаючи кнопки «Назад» / «Вперед» браузера)
window.addEventListener('hashchange', router);

// Перший запуск роутера
router();