import fs from 'fs';
import path from 'path';
import fetch from 'node-fetch';
import dotenv from 'dotenv';

dotenv.config(); // Загружаем переменные из .env

const TELEGRAM_TOKEN = process.env.TELEGRAM_TOKEN;
const CHAT_ID = process.env.CHAT_ID;

if (!TELEGRAM_TOKEN || !CHAT_ID) {
  console.error('Ошибка: TELEGRAM_TOKEN или CHAT_ID не задан.');
  process.exit(1);
}

const postsDir = path.join(process.cwd(), 'posts');
const stateDir = path.join(process.cwd(), 'state');
const stateFile = path.join(stateDir, 'last.txt');

// Проверка наличия папки posts
if (!fs.existsSync(postsDir)) {
  console.error('Ошибка: папка posts не найдена.');
  process.exit(1);
}

// Получаем список файлов Markdown и сортируем
const files = fs.readdirSync(postsDir).filter(f => f.endsWith('.md')).sort();

if (files.length === 0) {
  console.error('Ошибка: нет файлов для публикации в папке posts.');
  process.exit(1);
}

// Создаем папку state, если нет
if (!fs.existsSync(stateDir)) {
  fs.mkdirSync(stateDir, { recursive: true });
}

// Получаем последний индекс
let lastIndex = 0;
if (fs.existsSync(stateFile)) {
  const content = fs.readFileSync(stateFile, 'utf8');
  lastIndex = parseInt(content, 10) || 0;
}

// Берем следующий пост
const nextIndex = lastIndex % files.length;
const nextPostPath = path.join(postsDir, files[nextIndex]);
const nextPost = fs.readFileSync(nextPostPath, 'utf8');

// Отправка в Telegram
const url = `https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`;

fetch(url, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    chat_id: CHAT_ID,
    text: nextPost,
    parse_mode: 'Markdown'
  })
})
  .then(res => res.json())
  .then(data => {
    if (data.ok) {
      console.log('Пост успешно отправлен:', files[nextIndex]);
      fs.writeFileSync(stateFile, (nextIndex + 1).toString());
    } else {
      console.error('Ошибка при отправке поста:', data.description);
    }
  })
  .catch(err => console.error('Ошибка fetch:', err));