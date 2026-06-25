const sendToChatId = require('../utils/sendToChatId');

exports.handleWebhook = async (req, res) => {
    try {
        const update = req.body;

        if (!update || !update.message || !update.message.chat) {
            console.log('[TelegramWebhook] Update sin mensaje ignorado:', JSON.stringify(update).slice(0, 200));
            return res.sendStatus(200);
        }

        const chatId = update.message.chat.id;
        const text = update.message.text || '';
        const command = text.split(' ')[0].split('@')[0].toLowerCase();

        if (command === '/start') {
            const response = `Hola! Tu <b>Chat ID</b> es:\n\n<code>${chatId}</code>\n\nCopialo y pegalo en la aplicacion web para recibir alertas de tus sensores.`;
            await sendToChatId(chatId, response);
        } else {
            const response = `Hola! Tu <b>Chat ID</b> es:\n\n<code>${chatId}</code>\n\nCopialo y pegalo en la aplicacion web para recibir alertas de tus sensores.`;
            await sendToChatId(chatId, response);
        }

        console.log(`[TelegramWebhook] Respondido a chat ${chatId}`);
        return res.sendStatus(200);
    } catch (error) {
        console.error('[TelegramWebhook] Error:', error.message);
        return res.sendStatus(200);
    }
};
