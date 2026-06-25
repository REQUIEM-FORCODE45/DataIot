const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const moduloSchema = new Schema({
    host: {type: String, required: true},
    modulo: {type: String, required: true},
    id_modulo: {type: String, required: true},
    ubicacion: {type: String},
},  
{ timestamps: true });

const areaSchema = new Schema({
    name: {type: String},
    modulos: [moduloSchema]
},  
{ timestamps: true });

const sedeSchema = new Schema({
    name: {type: String},
    department: {type: String},
    department_code: {type: String},
    city: {type: String},
    city_code: {type: String},
    address: {type: String},
    host: [],
    areas: [areaSchema]
},  
{ timestamps: true });

const entidadSchema = new Schema({
    name: {type: String, required: true},
    nit: {type: String, required: true},
    verif: {type: String, required: true},
    phone: {type: String},
    email: {type: String, required: true},
    icon_name: {type: String},
    sedes: [sedeSchema]
},  
{ timestamps: true });

const Entidad = mongoose.model('Entidad', entidadSchema);
Entidad.sedes = mongoose.model('sedes', sedeSchema);
Entidad.sedes.areas = mongoose.model('areas', areaSchema);
Entidad.sedes.areas.modulos = mongoose.model('modulos', moduloSchema);

module.exports = Entidad;