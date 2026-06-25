require('dotenv').config();

const { 
    MONGO_URI_AUTH, 
    DATA_BACK,
    NODE_ENV
} = process.env;

const isProduction = NODE_ENV === 'production';

console.log('NODE_ENV:', NODE_ENV);
console.log('MONGO_URI:', MONGO_URI_AUTH);
module.exports = {
    mongoURI: isProduction ? MONGO_URI_AUTH : 'mongodb://localhost:27017/db_app_data_iot',
    sessionSecret: process.env.SESSION_SECRET || 'fallback-secret', // Clave secreta para sesiones
    //url bakcend
    url_data: isProduction ? DATA_BACK : 'http://localhost:3000',
}