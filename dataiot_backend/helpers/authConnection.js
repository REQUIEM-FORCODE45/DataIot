const mongoose = require('mongoose');

const MONGO_URI_AUTH = process.env.MONGO_URI_AUTH;

if (!MONGO_URI_AUTH) {
    console.warn('[AuthConnection] MONGO_URI_AUTH no está definido en .env');
}

const authConnection = mongoose.createConnection(MONGO_URI_AUTH, {
    maxPoolSize: 5,
    serverSelectionTimeoutMS: 5000
});

authConnection.on('connected', () => {
    console.log('[AuthConnection] Conectado a MONGO_URI_AUTH para User/Sensor');
});

authConnection.on('error', (err) => {
    console.error('[AuthConnection] Error de conexión:', err.message);
});

const userSchema = new mongoose.Schema({
    entidad_id: { type: String },
    state: { type: String },
    rol: { type: String },
    telegramChatId: { type: String, default: null },
    profile: {
        name: { type: String }
    }
}, { strict: false, versionKey: false });

const sensorSchema = new mongoose.Schema({
    modulo_id: { type: String },
    entidad_id: { type: String },
    hv: {
        nombre: { type: String }
    }
}, { strict: false, versionKey: false });

const AuthUser = authConnection.model('User', userSchema);
const AuthSensor = authConnection.model('Sensor', sensorSchema);

module.exports = { AuthUser, AuthSensor, authConnection };
