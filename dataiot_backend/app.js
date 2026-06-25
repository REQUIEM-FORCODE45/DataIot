require('dotenv').config();
const express = require('express');
const expressLayouts = require('express-ejs-layouts');
const http = require('http');
const { Server } = require('socket.io');
//const mysql = require("mysql");
//const myconn = require("express-myconnection");
//const {dbOptions} = require("./database/db")
const app = express();
const cors = require('cors')

const corsService = process.env.CORS_SERVICE ? process.env.CORS_SERVICE.split(',') : [];
const corsOptions = {
  origin: corsService, 
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-token']
};
app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: corsService.length ? corsService : '*',
    methods: ['GET', 'POST']
  }
});

// EJS MIDDLEWARES
app.use(expressLayouts);
app.set('view engine', 'ejs');

/// BODYPARSER
app.use(express.urlencoded({ extended: false }));
// For parsing application/json
app.use(express.json());

app.use(express.static(__dirname + "/public"));

/*app.use(myconn(mysql, dbOptions, 'single'));

// Inicialización de la base de datos
app.use((req, res, next) => {
  req.getConnection((err, connection) => {
    if (err) {
      console.error('Error al obtener conexión:', err);
      return next(err);
    }
    
    const { initializeDatabase } = require('./database/initialize');
    initializeDatabase(connection, (err, created) => {
      if (err) {
        console.error('Error en inicialización:', err);
        return next(err);
      }
      
      if (created) {
        // Opcional: Aquí podrías agregar datos iniciales si la tabla se acaba de crear
        const initialData = `
          INSERT INTO t_config (id_sensor, maximo, minimo, value, alert, observacion) 
          VALUES (?, ?, ?, ?, ?, ?)
        `;
        
        const defaultValues = [
          ['MT_BIOLACTIS_002', '30', '20', 'temp', true, 'Temperatura limite superado'],
          ['sensor_co2', '1000', '400', 'value1', false, 'CO2 normal']
        ];
        
        defaultValues.forEach(values => {
          connection.query(initialData, values, (err) => {
            if (err) console.error('Error al insertar datos iniciales:', err);
          });
        });
      }
      next();
    });
  });
});*/

// Conttroller MQTT
//const MQTTHandler = require('./controllers/mqtt_controller');
//const mqttClient = new MQTTHandler();
//mqttClient.connect();

const mqttControllerMongo = require('./controllers/mqtt_controller_mongo');
const mqttMongoClient = new mqttControllerMongo({ io });
mqttMongoClient.connect();

// Servicio de alertas automáticas (se inicia automáticamente al cargar el módulo)
require('./utils/alertService');

// ROUTES
app.use('/', require('./routes/indexRouters_mongo'));
app.use('/command', require('./routes/commandRouters_mongo')); 

io.on('connection', (socket) => {
  console.log(`Socket ${socket.id} connected`);

  socket.on('joinSensor', (sensorId) => {
    if (typeof sensorId === 'string' && sensorId.trim()) {
      socket.join(`sensor:${sensorId}`);
      console.log(`Socket ${socket.id} joined sensor:${sensorId}`);
    }
  });

  socket.on('leaveSensor', (sensorId) => {
    if (typeof sensorId === 'string' && sensorId.trim()) {
      socket.leave(`sensor:${sensorId}`);
      console.log(`Socket ${socket.id} left sensor:${sensorId}`);
    }
  });

  socket.on('joinSensorsAll', () => {
    socket.join('sensors:all');
    console.log(`Socket ${socket.id} subscribed to all sensors`);
  });

  socket.on('leaveSensorsAll', () => {
    socket.leave('sensors:all');
    console.log(`Socket ${socket.id} unsubscribed from all sensors`);
  });

  socket.on('disconnect', (reason) => {
    console.log(`Socket ${socket.id} disconnected (${reason})`);
  });
});

// CONNECTION PARAMETERES
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log("server is running on port:", PORT));

// ##############
