// models/alertLogModel.js
const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const alertLogSchema = new Schema({
    module_id: {
        type: String,
        required: true
    },
    entidad_id: {
        type: String
    },
    alert_time: {
        type: Date,
        default: Date.now
    },
    hours_without_data: {
        type: Number,
        required: true
    },
    recipients: [{
        type: String
    }],
    status: {
        type: String,
        enum: ['sent', 'failed', 'pending'],
        default: 'sent'
    },
    error_message: {
        type: String
    }
}, {
    timestamps: true
});

// Índices para búsquedas eficientes
alertLogSchema.index({ module_id: 1, alert_time: -1 });
alertLogSchema.index({ entidad_id: 1 });
alertLogSchema.index({ status: 1 });

module.exports = mongoose.model('AlertLog', alertLogSchema);