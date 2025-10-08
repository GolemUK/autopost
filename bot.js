const fs = require('fs');
const path = require('path');
const TelegramBot = require('node-telegram-bot-api');
const config = require('./config.json');

const bot = new TelegramBot(config.token, { polling: false });
const postsDir = path.join(__dirname, 'posts');

let postFiles = fs.readdirSync(postsDir).filter(f => f.endsWith('.md'));
postFiles.sort(); // чтобы посты шли по порядку
let index = 0;

function sendPost() {
  if (postFiles.length === 0) return;

  const filePath = path.join(postsDir, postFiles[index]);
  const content = fs.readFileSync(filePath, 'utf-8');

  bot.sendMessage(config.chat_id, content, { parse_mode: 'Markdown' })
    .then(() => {
      console.log(`Отправлен пост: ${postFiles[index]}`);
      index = (index + 1) % postFiles.length; // зацикливаем
    })
    .catch(err => console.error(err));
}

// Отправляем первый пост сразу
sendPost();

// Запускаем таймер на интервал
setInterval(sendPost, config.interval);
