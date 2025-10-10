import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

const TELEGRAM_TOKEN = process.env.TELEGRAM_TOKEN;
const CHAT_ID = process.env.CHAT_ID;

if (!TELEGRAM_TOKEN || !CHAT_ID) {
  console.error('Ошибка: TELEGRAM_TOKEN или CHAT_ID не задан.');
  process.exit(1);
}

const postsDir = path.join(process.cwd(), 'posts');
const stateDir = path.join(process.cwd(), 'state');
const stateFile = path.join(stateDir, 'last.txt');

// Проверяем наличие папки с постами
if (!fs.existsSync(postsDir)) {
  console.error('Ошибка: папка posts не найдена.');
  process.exit(1);
}

const files = fs.readdirSync(postsDir)
  .filter(f => f.endsWith('.md'))
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

if (files.length === 0) {
  console.error('Ошибка: нет файлов в папке posts.');
  process.exit(1);
}

// Создаем папку state при необходимости
if (!fs.existsSync(stateDir)) {
  fs.mkdirSync(stateDir, { recursive: true });
  console.log('Создана папка state');
}

// Загружаем индекс последнего поста
let lastIndex = -1;
if (fs.existsSync(stateFile)) {
  const content = fs.readFileSync(stateFile, 'utf8').trim();
  lastIndex = parseInt(content, 10);
}

// Определяем следующий пост
const nextIndex = lastIndex + 1;
if (nextIndex >= files.length) {
  console.log('✅ Все посты опубликованы. Новых нет.');
  process.exit(0);
}

const nextFile = files[nextIndex];
const postPath = path.join(postsDir, nextFile);
const postContent = fs.readFileSync(postPath, 'utf8');

// Отправляем в Telegram
const url = `https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`;

fetch(url, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    chat_id: CHAT_ID,
    text: postContent,
    parse_mode: 'Markdown'
  })
})
  .then(res => res.json())
  .then(data => {
    if (data.ok) {
      console.log(`✅ Успешно отправлен пост: ${nextFile}`);
      fs.writeFileSync(stateFile, nextIndex.toString());
    } else {
      console.error('Ошибка при отправке поста:', data.description);
    }
  })
  .catch(err => console.error('Ошибка fetch:', err));
