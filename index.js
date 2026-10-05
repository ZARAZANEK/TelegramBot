// index.js
const { TelegramBot } = require('node-telegram-bot-api');

const pool = require('./db');
const { gameOptions, againOptions } = require('./option');
require('dotenv').config();

const bot = new TelegramBot(process.env.TOKEN, { polling: true });

const chats = {};

//======================
// Запуск нової гри
//======================
async function startGame(chatId, userId) {
  const randomNumber = Math.floor(Math.random() * 10) + 1;
  chats[chatId] = randomNumber;

  await pool.query(
    `UPDATE users SET games = games + 1 WHERE telegram_id = $1`,
    [userId]
  );

  await bot.sendMessage(
    chatId,
    "🎮 Я загадав число від 1 до 10.\nОберіть число:",
    gameOptions
  );
}

//======================
// Команди бота
//======================
bot.setMyCommands([
  { command: "/start", description: "🚀 Запустити бота" },
  { command: "/info", description: "ℹ️ Інформація" },
  { command: "/game", description: "🎮 Вгадай число" },
  { command: "/stats", description: "📊 Моя статистика" },
  { command: "/top", description: "🏆 Лідери" },
  { command: "/help", description: "❓ Допомога" },
  { command: '/courses', description: '📚 Курси' },
  { command: '/pickcourse', description: '🎯 Підібрати курс' },
  { command: '/operator', description: '👨‍💻 Зв’язатися з оператором' }
]);

//======================
// Повідомлення
//======================
bot.on("message", async (msg) => {
  const chatId = msg.chat.id;
  const text = msg.text;

  try {
    if (text === "/start") {
      await pool.query(
        `INSERT INTO users (telegram_id, username, first_name, games, wins, losses)
         VALUES ($1,$2,$3,0,0,0)
         ON CONFLICT (telegram_id) DO NOTHING`,
        [msg.from.id, msg.from.username, msg.from.first_name]
      );

      return bot.sendMessage(
        chatId,
        `👋 Привіт, ${msg.from.first_name}!\n\nЛаскаво просимо до бота!\nВикористай команду /help щоб переглянути можливості.`
      );
    }

    if (text === "/info") {
      return bot.sendMessage(
        chatId,
        `👤 Ім'я: ${msg.from.first_name}\n🆔 Telegram ID: ${msg.from.id}\n🤖 Бот працює з PostgreSQL.`
      );
    }

    if (text === "/help") {
      return bot.sendMessage(
        chatId,
        `📋 Доступні команди\n\n/start - Запуск\n/info - Інформація\n/game - Гра\n/stats - Статистика\n/top - Лідери\n/courses - Курси\n/pickcourse - Підібрати курс\n/operator - Зв’язатися з оператором`
      );
    }

    if (text === "/game") {
      return startGame(chatId, msg.from.id);
    }

    if (text === "/stats") {
      const res = await pool.query(
        `SELECT games, wins, losses FROM users WHERE telegram_id = $1`,
        [msg.from.id]
      );
    if (!res.rows.length) {
      return bot.sendMessage(chatId, "ℹ️ У тебе ще немає статистики. Запусти гру командою /game!");
    }

    const { games, wins, losses } = res.rows[0];
      return bot.sendMessage(
    chatId,
    `📊 Твоя статистика:\nІгор: ${games}\nПеремог: ${wins}\nПоразок: ${losses}`
    );
      return bot.sendMessage(
        chatId,
        `📊 Твоя статистика:\nІгор: ${games}\nПеремог: ${wins}\nПоразок: ${losses}`
      );
    }

    if (text === "/top") {
      const res = await pool.query(
        `SELECT first_name, wins FROM users ORDER BY wins DESC LIMIT 5`
      );
      let leaderboard = "🏆 ТОП-5 гравців:\n";
      res.rows.forEach((u, i) => {
        leaderboard += `${i + 1}. ${u.first_name} — ${u.wins} перемог\n`;
      });
      return bot.sendMessage(chatId, leaderboard);
    }

  if (text === "/pickcourse") {
    const res = await pool.query("SELECT * FROM questions ORDER BY id ASC LIMIT 1");
    const question = res.rows[0];

    const optionsKeyboard = {
      reply_markup: {
        inline_keyboard: question.options.map(opt => [
          { text: opt, callback_data: JSON.stringify({ qid: question.id, answer: opt }) }
        ])
      }
    };

    await bot.sendMessage(chatId, question.text, optionsKeyboard);
  }

  } catch (err) {
    console.error(err);
    bot.sendMessage(chatId, "❌ Сталася помилка, спробуй ще раз.");
  }
});

//======================
// Обробка callback
//======================
bot.on("callback_query", async (msg) => {
  const chatId = msg.message.chat.id;
  const userId = msg.from.id;

  // Якщо це кнопка з гри
  if (!msg.data.startsWith("{")) {
    const data = msg.data;

    if (data === "/again") {
      return startGame(chatId, userId);
    }

    const randomNumber = chats[chatId];
    if (parseInt(data) === randomNumber) {
      await pool.query(
        `UPDATE users SET wins = wins + 1 WHERE telegram_id = $1`,
        [userId]
      );
      return bot.sendMessage(chatId, `🎉 Вітаю! Ви вгадали число ${randomNumber}!`, againOptions);
    } else {
      await pool.query(
        `UPDATE users SET losses = losses + 1 WHERE telegram_id = $1`,
        [userId]
      );
      return bot.sendMessage(chatId, `😢 Неправильно. Я загадав ${randomNumber}.`, againOptions);
    }
  }

  // Якщо це кнопка з вибору курсу
  const data = JSON.parse(msg.data); // { qid, answer }

  await pool.query(
    "INSERT INTO answers (telegram_id, question_id, answer) VALUES ($1, $2, $3)",
    [userId, data.qid, data.answer]
  );

  const nextRes = await pool.query("SELECT * FROM questions WHERE id = $1", [parseInt(data.qid, 10) + 1]);

  if (nextRes.rows.length) {
    const nextQuestion = nextRes.rows[0];
    const optionsKeyboard = {
      reply_markup: {
        inline_keyboard: nextQuestion.options.map(opt => [
          { text: opt, callback_data: JSON.stringify({ qid: nextQuestion.id, answer: opt }) }
        ])
      }
    };
    await bot.sendMessage(chatId, nextQuestion.text, optionsKeyboard);
  } else {
    await bot.sendMessage(chatId, "✅ Дякую за відповіді! Зараз підберу курс...");
    const res = await pool.query('SELECT answer FROM answers WHERE telegram_id = $1 ORDER BY question_id ASC', [userId]);
    const answers = res.rows.map(row => row.answer);

    const category = answers[0];
    const difficulty = answers[1];

    const courseRes = await pool.query(
      "SELECT * FROM courses WHERE category = $1 AND difficulty = $2 LIMIT 1",
      [category, difficulty]
    );

    if (courseRes.rows.length) {
      const course = courseRes.rows[0];
      await bot.sendMessage(chatId, `🎯 Найкращий курс для тебе:\n\n📚 ${course.title}\n🧩 Категорія: ${course.category}\n⚙️ Рівень: ${course.difficulty}\n⏱️ Тривалість: ${course.duration} годин\n\nНавички: ${course.skills.join(', ')}`)
    } else {
      await bot.sendMessage(chatId, "😕 Не вдалося знайти курс за твоїми відповідями.");
    }

    await pool.query("DELETE FROM answers WHERE telegram_id = $1", [userId]);
  }
});
