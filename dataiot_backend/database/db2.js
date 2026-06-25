// database.js
const mysql = require('mysql');
require('dotenv').config();

const dbConfig = {
  host: 'localhost', // o tu host de MySQL
  user: process.env.MYSQL_USER ?? 'root',
  password: process.env.MYSQL_PASSWORD ?? '',
  database: process.env.MYSQL_DATABASE ?? 'db_sensores'
};

const connection = mysql.createConnection(dbConfig);

connection.connect((err) => {
  if (err) {
    console.error('Error conectando a MySQL:', err.stack);
    return;
  }
  console.log('Conectado a MySQL como id', connection.threadId);
});

module.exports = connection;