const express = require("express");
require('dotenv').config();

const { addDataAmb, addDataTemp,
    start, table_sensor, getAllSensors, getSensor, getSensorByTime, getSensorConfig, setConfig,
    getLastDataSensor, getHistorico, getsSensors, getsSensorsAsync, getAllModulesLastDataOptimized, getAllModulesLastDataParallel,
    deleteConfigById, getConfigsByModule, getAlertHistory, getJobStatus
} = require("../controllers/commandControllers_mongo");
const router = express.Router();

const cors = require('cors')

var corsOptions = {
    origin: process.env.CORS_SERVICE.split(',') ?? 'http://localhost:9009',
    optionSuccessStatus:200
}

router.get("/getAllSensors", cors(corsOptions), getAllSensors); //Funciona

router.post("/start", table_sensor, start); //Funciona

router.post("/addDataAmb", addDataAmb); //Funciona

router.post("/addDataTemp", addDataTemp); // Funciona

// Get data by id_sensor
router.get("/get/:id_sensor/:length/data", getSensor); //Funciona

// Get data by id_sensor
router.get("/getTime/:id_sensor/:init/:end/data", cors(corsOptions), getSensorByTime); //Funciona

// Get last data by id_sensor
router.get("/get/:id_sensor/last", cors(corsOptions), getLastDataSensor); //Funciona

// Get data config sensor
router.get("/get/:id_sensor/config", cors(corsOptions), getSensorConfig); // Funciona

// Routers config
router.post("/setConfig", setConfig);

router.delete('/config/:id', deleteConfigById);

router.get('/configs/module/:id_sensor', getConfigsByModule) //Funciona
// End routers config

router.get("/get/:id_sensor/historico/:historico", cors(corsOptions), getHistorico) //Funciona 

router.get("/gets/:sensor_ids/:init/:end/data", cors(corsOptions), getsSensors) //Funciona
router.get("/gets/async/:sensor_ids/:init/:end/data", cors(corsOptions), getsSensorsAsync)
router.get("/job/:jobId", cors(corsOptions), getJobStatus);

// Ruta para el servicio de monitoreo
router.get('/modules/last-data', getAllModulesLastDataOptimized); // Funciona

// Ruta alternativa más rápida
router.get('/modules/last-data-fast', getAllModulesLastDataParallel); // Funciona

// Rutas de alertas
router.get('/alerts/:id_sensor?', cors(corsOptions), getAlertHistory);

module.exports = router;