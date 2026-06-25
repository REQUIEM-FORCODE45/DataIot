const mongoose = require('mongoose');

// Cache en memoria para acceso ultra-rápido O(1)
const modelCache = new Map();

/**
 * Obtiene o crea un modelo de Mongoose de forma dinámica.
 * @param {string} collectionName - Nombre de la colección (ID del sensor o registro).
 * @returns {mongoose.Model} - Modelo listo para realizar consultas.
 */
const getModel = (collectionName) => {
    // 1. Revisar si el modelo ya está en nuestro cache local
    if (modelCache.has(collectionName)) {
        return modelCache.get(collectionName);
    }

    // 2. Revisar si Mongoose ya lo conoce internamente (evita OverwriteModelError)
    if (mongoose.models[collectionName]) {
        modelCache.set(collectionName, mongoose.models[collectionName]);
        return mongoose.models[collectionName];
    }

    /**
     * 3. Definir un esquema flexible (strict: false)
     * Esto es vital para tus microredes, ya que un sensor de voltaje puede 
     * enviar datos diferentes a uno de temperatura o a uno de tus robots.
     */
    const dynamicSchema = new mongoose.Schema({}, { 
        strict: false,     // Permite guardar cualquier campo que envíe el sensor
        versionKey: false, // Elimina el campo __v de MongoDB
        timestamps: false  // Desactivamos los automáticos para usar tu getColombiaDate()
    });

    // 4. Crear el modelo forzando el nombre de la colección física
    const NewModel = mongoose.model(collectionName, dynamicSchema, collectionName);

    // 5. Guardar en cache y retornar
    modelCache.set(collectionName, NewModel);
    return NewModel;
};

module.exports = getModel;