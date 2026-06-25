const mongoose = require('mongoose');

// Helper para fecha en Colombia (GMT-5)
const getColombiaDate = () => {
    const offset = -5;
    return new Date(new Date().getTime() + (offset * 60 * 60 * 1000));
};

exports.getHomePage = async (req, res) => {
    console.log('Index controller (MongoDB)');

    try {
        // 1. Verificamos el estado de la conexión a MongoDB
        const dbStatus = mongoose.connection.readyState;
        
        /**
         * Estados de conexión:
         * 0: Desconectado, 1: Conectado, 2: Conectando, 3: Desconectando
         */
        if (dbStatus !== 1) {
            throw new Error("La base de datos MongoDB no está lista o conectada.");
        }

        // 2. En MongoDB no "creamos tablas". 
        // Simplemente nos aseguramos de que el sistema esté operativo.
        // Podríamos verificar si existen documentos iniciales si fuera necesario.
        
        console.log('Sistema de sensores operativo en MongoDB');
        
        res.status(200).render("welcome", { 
            user: false, 
            message: 'Conexión a MongoDB exitosa. Las colecciones se gestionan dinámicamente.',
            serverTime: getColombiaDate()
        });

    } catch (err) {
        console.error('Error en el controlador index:', err);
        res.status(200).render("welcome", { 
            user: false, 
            message: `Error: ${err.message}` 
        });
    }
};