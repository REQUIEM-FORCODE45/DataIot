const { AuthUser } = require('../helpers/authConnection');
const sendToChatId = require('./sendToChatId');

const sendTelegramAlert = async (userId, message) => {
    try {
        console.log(`[Telegram] Buscando chatId para usuario ${userId}...`);
        const user = await AuthUser.findById(userId).select('telegramChatId profile.name');
        if (!user || !user.telegramChatId) {
            console.log(`[Telegram] Usuario ${userId} NO tiene telegramChatId → no se envía`);
            return false;
        }

        console.log(`[Telegram] Enviando a ${user.profile?.name || userId} → chatId=${user.telegramChatId}`);
        return await sendToChatId(user.telegramChatId, message);
    } catch (error) {
        console.error(`[Telegram] Error: ${error.message}`);
        return false;
    }
};

module.exports = { sendTelegramAlert };
