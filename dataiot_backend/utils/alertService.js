const cron = require('node-cron');
const getModel = require('../helpers/getModel');
const getColombiaDate = require('../helpers/getColombianDate');
const { AuthSensor, AuthUser } = require('../helpers/authConnection');
const { sendTelegramAlert } = require('./telegramNotifier');

/**
 * Servicio de alertas automáticas
 * Ejecuta cada 5 minutos y verifica si los datos de sensores exceden límites
 */
const startAlertService = () => {
    console.log('[AlertService] Iniciando servicio de alertas');
    
    cron.schedule('*/5 * * * *', async () => {
        await checkAlerts();
    });
};

/**
 * Verifica todas las alertas activas
 */
let isRunning = false;

const checkAlerts = async () => {
    if (isRunning) {
        console.log('[AlertService] Ciclo anterior aún en ejecución → se omite este tick');
        return;
    }
    isRunning = true;
    try {
        const Config = getModel('config');
        const AlertHistory = getModel('alert_history');
        
        const now = getColombiaDate();
        
        const activeConfigs = await Config.find({ alert: true }).lean();
        
        const alertCount = activeConfigs.length;
        console.log(`[AlertService] Telegram: sensores con alert=true → ${alertCount}`);
        
        if (alertCount === 0) {
            console.log('[AlertService] Telegram: sin sensores activos, no se enviará nada');
            return;
        }
        
        for (const config of activeConfigs) {
            await processAlert(config, AlertHistory, now);
        }
        
    } catch (error) {
        console.error('[AlertService] Error en verificación:', error);
    } finally {
        isRunning = false;
    }
};

/**
 * Procesa una configuración de alerta individual
 */
const processAlert = async (config, AlertHistory, now) => {
    const { id_sensor, maximo, minimo, value: configValue } = config;
    
    try {
        const SensorModel = getModel(id_sensor);
        
        const fiveMinutesAgo = new Date(now.getTime() - (5 * 60 * 1000));
        
        const sensorData = await SensorModel.find({
            createAt: { $gte: fiveMinutesAgo }
        })
            .sort({ createAt: -1 })
            .lean();
        
        if (!sensorData || sensorData.length === 0) {
            return;
        }
        
        for (const data of sensorData) {
            const dataValue = data[configValue] ?? data.valor;
            
            if (dataValue === undefined || dataValue === null) {
                continue;
            }
            
            const numValue = parseFloat(dataValue);
            const numMax = maximo !== null ? parseFloat(maximo) : null;
            const numMin = minimo !== null ? parseFloat(minimo) : null;
            
            let alertType = null;
            
            if (numMax !== null && numValue > numMax) {
                alertType = 'maximo';
            } else if (numMin !== null && numValue < numMin) {
                alertType = 'minimo';
            }
            
            if (alertType) {
                const alertRecord = {
                    id_sensor,
                    configValue,
                    value: numValue,
                    limit: alertType === 'maximo' ? numMax : numMin,
                    alertType,
                    createAt: data.createAt || now,
                    detectedAt: now
                };
                
                await AlertHistory.updateOne(
                    { id_sensor, configValue, createAt: data.createAt },
                    { $set: alertRecord },
                    { upsert: true }
                );

                console.log(`[AlertService] Alerta guardada: ${id_sensor} | ${configValue}`);
                console.log(`[AlertService] → Telegram: notificación para sensor ${id_sensor} — variable: ${configValue} — valor: ${numValue} (${alertType})`);

                try {
                    await dispatchAlertNotifications(id_sensor, configValue, numValue, alertType, alertRecord.limit);
                } catch (notifError) {
                    console.error(`[AlertService] Error en notificaciones: ${notifError.message}`);
                }

                break;
            }
        }
        
    } catch (error) {
        console.error(`[AlertService] Error procesando alerta para ${id_sensor}:`, error);
    }
};

/**
 * Despacha notificaciones Telegram para una alerta detectada
 */
const dispatchAlertNotifications = async (id_sensor, configValue, value, alertType, limit) => {
    try {
        const sensor = await AuthSensor.findOne({ modulo_id: id_sensor });
        if (!sensor || !sensor.entidad_id) {
            console.log(`[AlertService] Telegram: sensor ${id_sensor} no encontrado en DB auth o sin entidad_id → no se notifica`);
            return;
        }

        const entidad_id = sensor.entidad_id;
        console.log(`[AlertService] Telegram: sensor ${id_sensor} → entidad_id=${entidad_id}`);
        const sensorName = sensor.hv?.nombre || id_sensor;
        const limitLabel = alertType === 'maximo' ? 'maximo' : 'minimo';

        const message =
            `<b>⚠️ Alerta de Sensor</b>\n\n` +
            `<b>Sensor:</b> ${sensorName} (${id_sensor})\n` +
            `<b>Variable:</b> ${configValue}\n` +
            `<b>Valor actual:</b> ${value}\n` +
            `<b>Limite ${limitLabel}:</b> ${limit}\n` +
            `<b>Fecha:</b> ${new Date().toLocaleString('es-CO', { timeZone: 'America/Bogota' })}`;

        const usersToNotify = await AuthUser.find({
            $or: [
                { entidad_id, state: 'active', telegramChatId: { $ne: null, $exists: true } },
                { rol: 'superAdmin', state: 'active', telegramChatId: { $ne: null, $exists: true } }
            ]
        }).select('_id telegramChatId profile.name rol entidad_id');

        console.log(`[AlertService] Telegram: usuarios a notificar → ${usersToNotify.length}`);

        if (usersToNotify.length === 0) {
            console.log(`[AlertService] Telegram: NADIE tiene telegramChatId activo para entidad_id=${entidad_id} ni superAdmin`);
            return;
        }

        for (const u of usersToNotify) {
            console.log(`[AlertService] Telegram: → ${u.profile?.name || 'sin nombre'} (rol=${u.rol}) chatId=${u.telegramChatId}`);
        }

        const results = await Promise.allSettled(
            usersToNotify.map(user => sendTelegramAlert(user._id, message))
        );

        const succeeded = results.filter(r => r.status === 'fulfilled' && r.value).length;
        console.log(`[AlertService] Telegram: notificaciones enviadas → ${succeeded}/${usersToNotify.length}`);
    } catch (error) {
        console.error(`[AlertService] Error en dispatchAlertNotifications: ${error.message}`);
    }
};

/**
 * Iniciar el servicio
 */
startAlertService();

module.exports = { checkAlerts, startAlertService };