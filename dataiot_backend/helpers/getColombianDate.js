/**
 * Genera un objeto Date ajustado a la zona horaria de Colombia (GMT-5).
 * Útil para mantener consistencia en registros de sensores y logs.
 * @returns {Date} Objeto de fecha con el ajuste de -5 horas.
 */
const getColombiaDate = () => {
    // Desfase horario de Colombia: UTC-5
    const offset = -5; 
    
    // Obtenemos la hora actual en UTC y sumamos el offset en milisegundos
    const colombiaTime = new Date(new Date().getTime() + (offset * 60 * 60 * 1000));
    
    return colombiaTime;
};

module.exports = getColombiaDate;