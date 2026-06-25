const mongoose = require('mongoose');
const Schema = mongoose.Schema;


const sensorSchema = new Schema({
    entidad_id: {type: String, required: true},
    entidad_name: {type: String},
    sede_id: {type: String, required: true},
    sede_name: {type: String},
    area_id: {type: String},
    area_name: {type: String},
    ubicacion: {type: String},
    host: {type: String},
    module: {type: String},
    tipo: {type: String},
    modulo_id: {type: String},
    calibration:{
        value: {type: Number, default: 0},
        date: {type: Date, default: Date.now}
    },
    hv: {
        nombre: {type: String},
        marca: {type: String},
        modelo: {type: String},
        serial: {type: String},
        area: {type: String},
        instalacion: {type: String},
        responsable: {type: String},
        verificacion: {type: String},
        image: {type: String}
    },
    mantenimientos: [
        {
            fecha: {type: Date, default: Date.now},
            frecuencia: {type: String},
            observaciones: {type: String}
        }
    ]
},
{ timestamps: true });

const Sensor = mongoose.model('Sensor', sensorSchema);

module.exports = Sensor;