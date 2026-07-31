const { TelegramBot } = require('node-telegram-bot-api');
const { gameOptions, againOptions } = require('./option.js');
const token = '8728953901:AAGWgmWeHDwtEYX8ahNi2t1Uxv5UD_8bFWE';

const bot = new TelegramBot(token, {
    polling: true
});

const chats = {};


const startGame = async (chatId) => {
               const randomNumber = Math.floor(Math.random() * 10) + 1;
            chats[chatId] = randomNumber;

            await bot.sendMessage(
                chatId,
                '🎮 Я загадав число від 1 до 10.\nНатисни кнопку нижче, щоб почати гру!',
                gameOptions
            ); 
}

const start = () => {

    bot.setMyCommands([
        { command: '/start', description: '🚀 Запустити бота' },
        { command: '/info', description: 'ℹ️ Інформація про бота' },
        { command: '/game', description: '🎮 Гра "Вгадай число"' },
        { command: '/help', description: '❓ Допомога' }
    ]);

    bot.on('message', msg => {
        const text = msg.text;
        const chatId = msg.chat.id;

        if (text === '/start') {
            return bot.sendMessage(
                chatId,
                `👋 Вітаю в боті спільноти CodeVerse!`
            );
        }

        if (text === '/game') {
            return startGame(chatId);
        }
        if (text === '/info') {
            return bot.sendMessage(
                chatId,
                `👤 Ваше ім'я: ${msg.from.first_name}\n\n🤖 Це простий Telegram-бот, створений спільнотою CodeVerse.`
            );
        }

        if (text === '/help') {
            return bot.sendMessage(
                chatId,
                `❓ Доступні команди:\n/start - Запустити бота\n/info - Інформація про бота\n/game - Гра "Вгадай число"\n/help - Допомога\n/course - Інформація про доступні курси\n/futurecourses - Майбутні курси\n/contacts - Контактна інформація`
            )
        }

        if (text === '/course') {
            return bot.sendMessage(
                chatId,
                `📚 *Доступні курси:*

        1️⃣ Основи програмування на Python
        2️⃣ Веброзробка (HTML, CSS, JavaScript)
        3️⃣ Розробка мобільних застосунків на Flutter
        4️⃣ Основи баз даних та SQL
        5️⃣ Розробка ігор на Unity

        👇 Натисніть кнопку нижче, щоб перейти на сайт.`,
                {
                    parse_mode: 'Markdown',
                    reply_markup: {
                        inline_keyboard: [
                            [
                                {
                                    text: "🌐 Відкрити сайт",
                                    url: "https://codeverse.com.ua"
                                }
                            ]
                        ]
                    }
                }
            );
        }

        if (text === '/futurecourses') {
            return bot.sendMessage(
                chatId,
                `🚀 Майбутні курси:\n\n1. Розробка штучного інтелекту та машинного навчання\n2. Кібербезпека та захист даних\n3. Розробка веб-додатків на React та Node.js\n4. Розробка ігор на Unreal Engine\n5. Основи DevOps та CI/CD\n\nСлідкуйте за нашими оновленнями, щоб бути в курсі майбутніх курсів!`
            )
        }

        return bot.sendMessage(
            chatId,
            '❌ Я не зрозумів команду.\nСкористайтеся /start, /info або /game.'
        );
    });
}    

    bot.on('callback_query', msg => {
        const data = msg.data;
        const chatId = msg.message.chat.id;
        if (data === '/again') {
            return startGame(chatId);
        }
        if (data === chats[chatId]) {
            bot.sendMessage(chatId, `🎉 Вітаю! Ви вгадали число ${chats[chatId]}!`, againOptions);
        } else {
            bot.sendMessage(chatId, `❌ На жаль, це не те число. Спробуйте ще раз! бот загадав цифру ${chats[chatId]}`, againOptions);
        }
    })

start();