// post.js (no gray-matter)
import fs from "fs";
import path from "path";
import dotenv from "dotenv";

dotenv.config();

const TELEGRAM_TOKEN = process.env.TELEGRAM_TOKEN;
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID;

if (!TELEGRAM_TOKEN || !TELEGRAM_CHAT_ID) {
  console.error("❌ Missing TELEGRAM_TOKEN or TELEGRAM_CHAT_ID");
  process.exit(1);
}

const postsDir = path.join(process.cwd(), "posts");
const stateDir = path.join(process.cwd(), "state");
const stateFile = path.join(stateDir, "last.txt");

if (!fs.existsSync(postsDir)) {
  console.error("❌ posts folder not found:", postsDir);
  process.exit(1);
}

if (!fs.existsSync(stateDir)) fs.mkdirSync(stateDir, { recursive: true });

const files = fs.readdirSync(postsDir).filter(f => f.endsWith(".md"))
  .sort((a,b) => a.localeCompare(b, undefined, { numeric: true }));
if (files.length === 0) {
  console.error("❌ No .md files in posts");
  process.exit(1);
}

let lastIndex = -1;
if (fs.existsSync(stateFile)) {
  const txt = fs.readFileSync(stateFile, "utf8").trim();
  lastIndex = parseInt(txt, 10);
  if (Number.isNaN(lastIndex)) lastIndex = -1;
}

const nextIndex = lastIndex + 1;
if (nextIndex >= files.length) {
  console.log("✅ All posts published.");
  process.exit(0);
}

const nextFile = files[nextIndex];
const raw = fs.readFileSync(path.join(postsDir, nextFile), "utf8");
const body = raw; // просто весь текст .md

function escapeKeepBold(text) {
  const token = "___BOLDTOKEN___";
  const boldMatches = [];
  let tmp = text.replace(/\*\*(.*?)\*\*/gs, (m, p1) => {
    boldMatches.push(p1);
    return token;
  });

  tmp = tmp.replace(/([_*\[\]()~`>#+\-=|{}.!\\])/g, "\\$1");

  let i = 0;
  tmp = tmp.replace(new RegExp(token, "g"), () => {
    const inner = boldMatches[i++].replace(/([_*$begin:math:display$$end:math:display$()~`>#+\-=|{}.!\\])/g, "\\$1");
    return `**${inner}**`;
  });

  return tmp;
}

const safeText = escapeKeepBold(body.trim());

const url = `https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`;
const payload = {
  chat_id: TELEGRAM_CHAT_ID,
  text: safeText,
  parse_mode: "MarkdownV2"
};

(async () => {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    console.log("Telegram response:", data);
    if (data.ok) {
      fs.writeFileSync(stateFile, nextIndex.toString());
      console.log("✅ Sent:", nextFile);
    } else {
      console.error("❌ Telegram error:", data.description);
    }
  } catch (err) {
    console.error("Fetch error:", err);
  }
})();
