const https = require('https');

const sendToChatId = async (chatId, message) => {
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    if (!botToken) {
        console.warn('[Telegram] TELEGRAM_BOT_TOKEN no configurado en .env');
        return false;
    }

    try {
        const body = JSON.stringify({
            chat_id: chatId,
            text: message,
            parse_mode: 'HTML'
        });

        const data = await new Promise((resolve, reject) => {
            const req = https.request(
                `https://api.telegram.org/bot${botToken}/sendMessage`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Content-Length': Buffer.byteLength(body)
                    }
                },
                (res) => {
                    let raw = '';
                    res.on('data', (chunk) => { raw += chunk; });
                    res.on('end', () => {
                        try { resolve(JSON.parse(raw)); }
                        catch (e) { reject(e); }
                    });
                }
            );
            req.on('error', reject);
            req.write(body);
            req.end();
        });

        if (!data.ok) {
            console.error(`[Telegram] Error API: ${data.description}`);
            return false;
        }

        console.log(`[Telegram] Mensaje enviado a ${chatId}`);
        return true;
    } catch (error) {
        console.error(`[Telegram] Error HTTP: ${error.message}`);
        return false;
    }
};

module.exports = sendToChatId;
