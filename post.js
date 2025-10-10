import fs from 'fs';
import path from 'path';
import TelegramBot from 'node-telegram-bot-api';
import matter from 'gray-matter';

const token = process.env.TELEGRAM_TOKEN;
const chatId = process.env.TELEGRAM_CHAT_ID;
const bot = new TelegramBot(token, { polling: false });

const postsDir = './posts';
const sentDir = './sent';

// Безопасное экранирование Markdown
function escapeMarkdown(text) {
  return text
    // не трогаем жирный текст
    .replace(/(?!\*\*)([*_`~>#+=|{}.!-])/g, '\\$1');
}

// Загружаем список уже опубликованных постов
if (!fs.existsSync(sentDir)) fs.mkdirSync(sentDir);
const sentPosts = new Set(fs.readdirSync(sentDir));

async function sendNextPost() {
  const files = fs.readdirSync(postsDir)
    .filter(file => file.endsWith('.md'))
    .sort();

  for (const file of files) {
    if (sentPosts.has(file)) continue;

    const filePath = path.join(postsDir, file);
    const content = fs.readFileSync(filePath, 'utf-8');
    const { data, content: body } = matter(content);

    const text = escapeMarkdown(body.trim());

    try {
      await bot.sendMessage(chatId, text, { parse_mode: 'Markdown' });
      console.log(`✅ Отправлен пост: ${file}`);

      fs.writeFileSync(path.join(sentDir, file), '');
      break;
    } catch (error) {
      console.error(`❌ Ошибка при отправке ${file}:`, error.message);
    }
  }
}

sendNextPost();
