const express = require("express");
require('dotenv').config();

const { addDataAmb, addDataTemp,
    start, table_sensor, getAllSensors, getSensor, getSensorByTime, getSensorConfig, setConfig,
    getLastDataSensor, getHistorico, getsSensors, getAllModulesLastDataOptimized, getAllModulesLastDataParallel,
    deleteConfigById, getConfigsByModule
} = require("../controllers/commandControllers");
const router = express.Router();

const cors = require('cors')

var corsOptions = {
    origin: process.env.CORS_SERVICE.split(',') ?? 'http://localhost:9009',
    optionSuccessStatus:200
}

router.get("/getAllSensors", cors(corsOptions), getAllSensors);

router.post("/start", table_sensor, start);

router.post("/addDataAmb", addDataAmb);

router.post("/addDataTemp", addDataTemp);

// Get data by id_sensor
router.get("/get/:id_sensor/:length/data", getSensor);

// Get data by id_sensor
router.get("/getTime/:id_sensor/:init/:end/data", cors(corsOptions), getSensorByTime);

// Get last data by id_sensor
router.get("/get/:id_sensor/last", cors(corsOptions), getLastDataSensor);

// Get data config sensor
router.get("/get/:id_sensor/config", cors(corsOptions), getSensorConfig);

// Routers config
router.post("/setConfig", setConfig);

router.delete('/config/:id', deleteConfigById);

router.get('/configs/module/:id_sensor', getConfigsByModule)
// End routers config

router.get("/get/:id_sensor/historico/:historico", cors(corsOptions), getHistorico)

router.get("/gets/:sensor_ids/:init/:end/data", cors(corsOptions), getsSensors)

// Ruta para el servicio de monitoreo
router.get('/modules/last-data', getAllModulesLastDataOptimized);

// Ruta alternativa más rápida
router.get('/modules/last-data-fast', getAllModulesLastDataParallel);

module.exports = router;
