const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const areaSchema = new Schema({
    name: {type: String},
    id_area: {type: Schema.Types.ObjectId,},
},  
{ timestamps: true });

const sedeSchema = new Schema({
    name: {type: String},
    id_sede: {type: Schema.Types.ObjectId,},
    areas: [areaSchema]
},  
{ timestamps: true });

const userSchema = new Schema({
    entidad_id: {type: String, required: true},
    state: {type: String, default: 'active'},
    rol: {type: String, default: 'User'},
    telegramChatId: { type: String, default: null },
    registro: {
        email: {type: String, required: true},
        password: {type: String, required: true},
    },
    profile: {
        name: {type: String},
        identification_type : {type: String},
        identification: {type: String, required: true},
        phone: {type: String},
        address: {type: String},
    },
    permisos: {
        view: {type: Boolean, default: false},
        write: {type: Boolean, default: false},
        edit: {type: Boolean, default: false},
        delete: {type: Boolean, default: false},
    },
    sedes: [sedeSchema]
},
{ timestamps: true });

const User = mongoose.model('User', userSchema);

module.exports = User;