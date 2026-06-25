const mqtt = require('mqtt');
const mongoose = require('mongoose');

const mongoURI = process.env.MONGO_URI;

class MQTTHandlerMongo {
    constructor(options = {}) {
        this.mqttClient = null;
        this.host = 'mqtt://54.88.234.99';
        this.topic = 'sensor/+/+';
        this.models = new Map(); 
        this.io = options.io;
        this.broadcastRoom = 'sensors:all';
        
        this.baseSchema = new mongoose.Schema({
            id_sensor: String,
            createAt: { type: Date } // Quitamos el default para manejarlo manualmente
        }, { strict: false, versionKey: false, timestamps: false });
    }

    // HELPER: Genera la fecha actual ajustada a GMT-5
    getColombiaDate(baseDate = new Date()) {
        const offset = -5; // Colombia es UTC-5
        // Calculamos la hora sumando el offset en milisegundos
        return new Date(baseDate.getTime() + (offset * 60 * 60 * 1000));
    }

    async connect() {
        try {
            await mongoose.connect(mongoURI, { maxPoolSize: 10 });
            console.log('🚀 MongoDB conectado (Pool optimizado)');

            this.mqttClient = mqtt.connect(this.host, {
                keepalive: 60,
                reconnectPeriod: 5000,
                clientId: `tester_mongo_${Math.random().toString(16).slice(2, 6)}` // ID único para evitar conflictos
            });

            this.mqttClient.on('connect', () => {
                this.mqttClient.subscribe(this.topic);
                console.log('📡 Suscrito a topics (Pruebas MongoDB)');
            });

            this.mqttClient.on('message', (topic, message) => {
                this.handleIncomingMessage(topic, message).catch(console.error);
            });

        } catch (err) {
            console.error('❌ Error Crítico:', err);
        }
    }

    // Dentro de tu clase MQTTHandlerMongo o como función independiente
    getSensorModel(sensorId) {
        // 1. Verificar si Mongoose ya tiene compilado este modelo
        if (mongoose.models[sensorId]) {
            return mongoose.models[sensorId];
        }

        // 2. Si no existe, definir el esquema (usando tu lógica flexible)
        const dynamicSchema = new mongoose.Schema({}, { 
            strict: false, 
            versionKey: false 
        });

        // 3. Crear y retornar el nuevo modelo
        // El tercer parámetro asegura que la colección se llame exactamente como el sensorId
        return mongoose.model(sensorId, dynamicSchema, sensorId);
    }

    emitSensorEvent(id_sensor, type_sensor, payload) {
        if (!this.io || !id_sensor) return;
        const eventPayload = {
            id_sensor,
            type_sensor,
            payload,
            timestamp: new Date().toISOString()
        };
        const roomName = `sensor:${id_sensor}`;
        this.io.to(roomName).emit('sensor:update', eventPayload);
        this.io.to(this.broadcastRoom).emit('sensor:update', eventPayload);
    }

    async handleIncomingMessage(topic, message) {
        const segments = topic.split('/');
        const type_sensor = segments[1];
        const id_sensor = segments[2];
        
        let data;
        try {
            data = JSON.parse(message.toString());
        } catch (e) { return; }

        const Model = this.getSensorModel(id_sensor);

        switch (type_sensor) {
            case 'temp':
            case 'temperatura':
            case 'ambiente':
            case 'energy': {
                const record = {
                    ...data,
                    createAt: this.getColombiaDate() // Ajuste GMT-5
                };
                await Model.collection.insertOne(record);
                this.emitSensorEvent(id_sensor, type_sensor, record);
                break;
            }

            case 'offlinetemp':
                if (Array.isArray(data)) await this.insertOffline(Model, data, id_sensor);
                break;

            case 'start':
                await this.registerSensorStart(id_sensor, data);
                break;
        }
    }

    async insertOffline(Model, dataArray, id_sensor) {
        const now = this.getColombiaDate(); // Fecha base ya en GMT-5
        const FIVE_MINUTES = 5 * 60 * 1000;

        const docs = dataArray.map((item, i) => ({
            temp: item.temp || item,
            // Restamos los intervalos de 5 min a la fecha de Colombia
            createAt: new Date(now.getTime() - ((dataArray.length - i) * FIVE_MINUTES)),
            is_offline: true
        }));

        await Model.insertMany(docs, { ordered: false });
        this.emitSensorEvent(id_sensor, 'offlinetemp', docs);
        console.log(`✅ Bulk insert (${docs.length} registros) en GMT-5 para ${Model.modelName}`);
    }

    async registerSensorStart(id_sensor, data) {
        const Registry = this.getSensorModel('sensors_registry');
        await Registry.updateOne(
            { id_sensor },
            { $set: { ...data, lastSeen: this.getColombiaDate() } }, // Ajuste GMT-5
            { upsert: true }
        );
        const payload = { ...data, lastSeen: this.getColombiaDate(), id_sensor };
        this.emitSensorEvent(id_sensor, 'start', payload);
    }
}

module.exports = MQTTHandlerMongo;
