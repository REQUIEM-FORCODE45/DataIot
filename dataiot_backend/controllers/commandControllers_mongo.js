const getColombiaDate = require("../helpers/getColombianDate");
const getModel = require("../helpers/getModel");
const { createJob, getJob, updateJob } = require("../utils/jobManager");


//getAllSensors
exports.getAllSensors = async (req, res) => {
    console.log('Obteniendo todos los sensores (Live Registry en MongoDB)');
    
    try {
        /**
         * En MongoDB, 'sensors_registry' ya contiene el estado más reciente.
         * No necesitamos JOINs ni subconsultas de MAX(createdAt) porque 
         * el registro se sobrescribe con la última IP y hora en cada 'start'.
         */
        const SensorsRegistry = getModel('sensors_registry');

        const sensors = await SensorsRegistry.find()
            .sort({ lastSeen: -1 }) // Ordenar por los más recientes (GMT-5)
            .lean();                // Retorna objetos JS planos para mayor velocidad

        // Mapeamos los campos para mantener compatibilidad con tu frontend si es necesario
        const formattedRows = sensors.map(s => ({
            id_sensor: s.id_sensor,
            type: s.type,
            ip: s.ip,
            createdAt: s.lastSeen // Usamos lastSeen que es el equivalente al start de SQL
        }));

        res.json(formattedRows);

    } catch (err) {
        console.error('Error al obtener sensores:', err);
        res.status(500).send({
            success: false,
            message: 'Error al consultar el registro de sensores',
            error: err.message
        });
    }
};


///addDataAmb
exports.addDataAmb = async (req, res) => {
    const { id_sensor, value1, value2, value3, value4 } = req.body;
    console.log(`Post data ambiente (HTTP) - ID: ${id_sensor}`);

    try {
        // 1. Obtenemos el modelo dinámico para la colección del sensor
        const Model = getModel(id_sensor);

        // 2. Inserción directa mediante el driver nativo (alto rendimiento)
        // Usamos la función helper getColombiaDate para mantener la consistencia GMT-5
        await Model.collection.insertOne({
            value1,
            value2,
            value3,
            value4,
            createAt: getColombiaDate() 
        });

        // 3. Respuesta de éxito
        res.status(200).send('datos de AMBIENTE registrados con exito en MongoDB');

    } catch (err) {
        console.error('Error en addDataAmb:', err);
        res.status(500).send({
            success: false,
            message: 'Error al registrar datos de ambiente en MongoDB',
            error: err.message
        });
    }
};


///addDataTemp
exports.addDataTemp = async (req, res) => {
    const { id_sensor, temp } = req.body;
    console.log('POST Sensor Temperatura (HTTP)');
    console.log(req.body);

    try {
        // 1. Obtenemos el modelo dinámico basado en el ID del sensor
        const Model = getModel(id_sensor);

        // 2. Insertamos el documento directamente en la colección
        // Usamos getColombiaDate() para asegurar el registro en GMT-5
        await Model.collection.insertOne({
            temp: temp,
            createAt: getColombiaDate()
        });

        console.log('¡Éxito en MongoDB!');
        
        // 3. Mantenemos la respuesta original para compatibilidad con el hardware
        res.status(200).send({
            response: 'datos de TEMPERATURA registrados con exito'
        });

        /**
         * Nota para David: Si en el futuro necesitas enviar comandos al sensor 
         * (como los códigos 201, 202 que tenías comentados), 
         * puedes usar res.status(201).send(...) aquí mismo.
         */

    } catch (err) {
        console.error('Error en addDataTemp:', err);
        res.status(500).send({
            success: false,
            message: 'Error interno al registrar temperatura',
            error: err.message
        });
    }
};


///table_sensor
exports.table_sensor = async (req, res, next) => {
    const { id_sensor, type, ip } = req.body;
    console.log('Verificando registro de sensor en MongoDB...');
    console.log(req.body);
    console.log("-----------------------------");

    try {
        /**
         * 1. Inventario Centralizado:
         * En lugar de crear tablas físicas por sensor, usamos la colección 
         * 'sensors_registry' que ya definimos en el controlador MQTT.
         */
        const Registry = getModel('sensors_registry');

        /**
         * 2. Operación Atómica (UPSERT):
         * Reemplazamos toda tu lógica de IF/ELSE y CREATE TABLE con un solo 'updateOne'.
         * - Si el sensor NO existe: Lo crea con sus datos iniciales.
         * - Si el sensor YA existe: Actualiza su IP y la fecha de última actividad.
         */
        await Registry.updateOne(
            { id_sensor: id_sensor }, 
            { 
                $set: { 
                    type: type, 
                    ip: ip, 
                    lastSeen: getColombiaDate() // GMT-5 para Colombia
                } 
            }, 
            { upsert: true } 
        );

        /**
         * 3. Dinamismo de Colecciones:
         * No necesitamos ejecutar "CREATE TABLE". En MongoDB, en cuanto el 
         * sensor envíe su primer dato (temp o ambiente), la colección con su 
         * nombre se creará automáticamente.
         */
        
        console.log(`Sensor ${id_sensor} registrado/actualizado. Continuando al siguiente middleware...`);
        return next();

    } catch (err) {
        console.error('Error en table_sensor (MongoDB):', err);
        return res.status(500).send({
            success: false,
            message: 'Error al procesar el registro del sensor en MongoDB',
            error: err.message
        });
    }
};

///Start
exports.start = async (req, res) => {
    const { id_sensor, ip } = req.body;
    console.log(`Registro de inicio (START) para el sensor: ${id_sensor}`);

    try {
        /**
         * 1. Colección de Log de Inicios:
         * Usamos una colección llamada 'starts_log' para guardar cada evento 
         * de reinicio de forma histórica, similar a tu tabla 'start' en SQL.
         */
        const StartModel = getModel('starts_log');

        /**
         * 2. Inserción de Evento:
         * Registramos el ID del sensor, su IP actual y la fecha ajustada a GMT-5.
         */
        await StartModel.collection.insertOne({
            id_sensor: id_sensor,
            ip: ip,
            createdAt: getColombiaDate() // Aseguramos zona horaria de Colombia
        });

        console.log(`Evento START registrado con éxito para ${id_sensor}`);

        /**
         * 3. Respuesta de Éxito:
         * Mantenemos el código de estado 201 (Created) que ya usabas en SQL.
         */
        res.status(201).send('info start register');

    } catch (err) {
        console.error('Error en función start (MongoDB):', err);
        res.status(500).send({
            success: false,
            message: 'Error al registrar el inicio del sensor',
            error: err.message
        });
    }
};


///getSensor
exports.getSensor = async (req, res) => {
    const { id_sensor, length } = req.params;
    console.log(`Consulta de datos y configuración para el sensor: ${id_sensor}`);
    
    let response = {};

    try {
        // 1. Obtenemos los modelos necesarios
        const Model = getModel(id_sensor); // Colección dinámica de telemetría
        const Config = getModel('config');  // Colección de configuraciones

        /**
         * 2. Ejecución en Paralelo:
         * En lugar de esperar a que termine la primera consulta para empezar la segunda,
         * usamos Promise.all para disparar ambas al mismo tiempo.
         */
        const [dataRows, configRows] = await Promise.all([
            // Consulta de telemetría: orden descendente y límite definido
            Model.find()
                .sort({ createAt: -1 })
                .limit(parseInt(length) || 10)
                .lean(),
            
            // Consulta de configuración del sensor
            Config.find({ id_sensor: id_sensor }).lean()
        ]);

        // 3. Estructuramos la respuesta exactamente como la esperaba el frontend
        response.data = dataRows;
        response.config = configRows;

        res.json(response);

    } catch (err) {
        console.error(`Error al consultar sensor ${id_sensor}:`, err);
        res.status(500).send({
            success: false,
            message: 'Error al obtener datos del sensor y su configuración',
            error: err.message
        });
    }
};


///getSensorByTime
exports.getSensorByTime = async (req, res) => {
    const { id_sensor, init, end } = req.params;
    console.log(`Consulta histórica para el sensor: ${id_sensor}`);
    console.log(`Rango: ${init} hasta ${end}`);

    try {
        const Model = getModel(id_sensor);
        const Config = getModel('config');

        /**
         * Ejecución paralela para optimizar el tiempo de respuesta.
         * MongoDB procesa ambas búsquedas simultáneamente.
         */
        const [dataRows, configRows] = await Promise.all([
            // Consulta por rango de fechas
            Model.find({
                createAt: { 
                    $gte: new Date(init), // Mayor o igual que (init)
                    $lte: new Date(end)   // Menor o igual que (end)
                }
            })
            .sort({ createAt: -1 })
            .lean(),

            // Consulta de configuración
            Config.find({ id_sensor: id_sensor }).lean()
        ]);

        res.json({
            data: dataRows,
            config: configRows
        });

    } catch (err) {
        console.error(`Error en consulta histórica de ${id_sensor}:`, err);
        res.status(500).send({
            success: false,
            message: 'Error al obtener el histórico del sensor',
            error: err.message
        });
    }
};


///getSensorConfig
exports.getSensorConfig = async (req, res) => {
    const { id_sensor } = req.params;
    console.log(`Consulta de configuración para el sensor: ${id_sensor}`);

    try {
        /**
         * 1. Acceso al Modelo:
         * Utilizamos el helper getModel para acceder a la colección 'config'.
         */
        const Config = getModel('config');

        /**
         * 2. Consulta de Datos:
         * Buscamos la configuración filtrando por el ID del sensor.
         * Usamos .lean() para obtener un objeto JSON puro, optimizando la memoria.
         */
        const configRows = await Config.find({ id_sensor: id_sensor }).lean();

        /**
         * 3. Respuesta:
         * Retornamos los datos en formato JSON, manteniendo la compatibilidad
         * con lo que el frontend ya espera recibir.
         */
        res.json(configRows);

    } catch (err) {
        console.error(`Error al obtener configuración del sensor ${id_sensor}:`, err);
        res.status(500).send({
            success: false,
            message: 'Error interno al consultar la configuración en MongoDB',
            error: err.message
        });
    }
};


///setConfig
exports.setConfig = async (req, res) => {
    const { id_sensor, value } = req.body;
    console.log(`POST data config (MongoDB) - id_sensor: ${id_sensor}`);
    
    try {
        // 1. Validación básica de campos requeridos
        if (!id_sensor || !value) {
            return res.status(400).json({
                success: false,
                message: `Los campos id_sensor y value son requeridos`
            });
        }

        // 2. Acceso al modelo de configuración
        const Config = getModel('config');

        // 3. Preparación de los datos con lógica de limpieza
        const configData = {
            id_sensor: id_sensor,
            maximo: req.body.maximo || null,
            minimo: req.body.minimo || null,
            value: value,
            alert: req.body.alert === true || req.body.alert === 'true' || req.body.alert === 1,
            observacion: req.body.observacion || '',
            updatedAt: getColombiaDate() // Registro en horario de Colombia (GMT-5)
        };

        /**
         * 4. Operación UPSERT:
         * Buscamos por id_sensor Y value. Si existe, actualiza ($set). Si no, lo crea (upsert: true).
         * Esto reemplaza la necesidad de verificar manualmente si el registro existe.
         */
        const result = await Config.updateOne(
            { id_sensor: id_sensor, value: value },
            { $set: configData },
            { upsert: true }
        );

        // Determinamos la acción realizada para la respuesta
        const action = result.upsertedCount > 0 ? 'created' : 'updated';
        console.log(`Configuración ${action} para sensor: ${id_sensor}`);
        
        // 5. Respuesta consistente con tu API original
        res.json({
            success: true,
            message: `Configuración ${action === 'created' ? 'registrada' : 'actualizada'} con éxito`,
            action: action,
            data: configData
        });

    } catch (error) {
        console.error('Error en setConfig (MongoDB):', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor en MongoDB',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};


///deleteConfigById
exports.deleteConfigById = async (req, res) => {
    const { id } = req.params;
    console.log(`DELETE config (MongoDB) - id: ${id}`);

    try {
        // 1. Validación de entrada
        if (!id) {
            return res.status(400).json({
                success: false,
                message: 'Se requiere el parámetro ID'
            });
        }

        const Config = getModel('config');

        /**
         * 2. Eliminación Atómica:
         * 'findByIdAndDelete' busca el documento por su _id y lo elimina.
         * Si lo encuentra, retorna el objeto borrado ANTES de eliminarlo de la memoria, 
         * lo que nos permite recuperar el 'id_sensor' para el log.
         */
        const deletedDoc = await Config.findByIdAndDelete(id).lean();

        // 3. Verificación de existencia
        if (!deletedDoc) {
            return res.status(404).json({
                success: false,
                message: 'Configuración no encontrada en MongoDB'
            });
        }

        console.log(`Configuración eliminada - ID: ${id}, Sensor: ${deletedDoc.id_sensor}`);

        // 4. Respuesta exitosa consistente
        res.json({
            success: true,
            message: 'Configuración eliminada correctamente',
            deletedId: id,
            deletedSensor: deletedDoc.id_sensor
        });

    } catch (error) {
        console.error('Error en deleteConfigById (MongoDB):', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor al eliminar configuración',
            error: error.message
        });
    }
};


////getConfigsByModule
exports.getConfigsByModule = async (req, res) => {
    const { id_sensor } = req.params;
    
    console.log(`Buscando configuraciones para el patrón: ${id_sensor}`);
    
    try {
        // 1. Validación de parámetro
        if (!id_sensor) {
            return res.status(400).json({
                success: false,
                message: 'Se requiere el parámetro id_sensor'
            });
        }

        const Config = getModel('config');

        /**
         * 2. Búsqueda con Regex (Equivalente a LIKE %...%):
         * - $regex: id_sensor -> Busca la cadena dentro del campo.
         * - $options: 'i' -> Hace que la búsqueda sea insensible a mayúsculas/minúsculas.
         * - .sort({ value: 1 }) -> Ordena por el campo 'value' de forma ascendente.
         */
        const configs = await Config.find({ 
            id_sensor: { $regex: id_sensor, $options: 'i' } 
        })
        .sort({ value: 1 }) 
        .lean();

        console.log(`Configuraciones encontradas: ${configs.length}`);

        // 3. Verificación de resultados
        if (configs.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'No se encontraron configuraciones para este criterio',
                search_term: id_sensor
            });
        }

        // 4. Respuesta exitosa
        res.json({
            success: true,
            count: configs.length,
            search_term: id_sensor,
            data: configs
        });

    } catch (error) {
        console.error('Error en getConfigsByModule (MongoDB):', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener las configuraciones en MongoDB',
            error: error.message
        });
    }
};


///getLastDataSensor
exports.getLastDataSensor = async (req, res) => {
    const { id_sensor } = req.params;
    console.log(`Consulta de último dato para el sensor: ${id_sensor}`);
    
    let responseData = {};

    try {
        // 1. Obtenemos los modelos para la telemetría y la configuración
        const SensorModel = getModel(id_sensor);
        const ConfigModel = getModel('config');

        /**
         * 2. Ejecución Paralela:
         * Disparamos ambas consultas al mismo tiempo para minimizar la latencia.
         */
        const [lastRecord, configData] = await Promise.all([
            // Obtenemos el registro más reciente ordenando por fecha descendente
            SensorModel.findOne()
                .sort({ createAt: -1 })
                .lean(),
            
            // Obtenemos la configuración asociada a este sensor
            ConfigModel.find({ id_sensor: id_sensor }).lean()
        ]);

        /**
         * 3. Estructuración de Respuesta:
         * Mantenemos la estructura original 'data.data' y 'data.config' 
         * para que tu frontend siga funcionando sin cambios.
         */
        responseData.data = lastRecord ? [lastRecord] : []; // SQL devolvía un array, mantenemos la consistencia
        responseData.config = configData;

        res.json(responseData);

    } catch (err) {
        console.error(`Error al obtener el último dato de ${id_sensor}:`, err);
        res.status(500).send({
            success: false,
            message: 'Error al consultar el último estado del sensor en MongoDB',
            error: err.message
        });
    }
};


///getHistorico 
exports.getHistorico = async (req, res) => {
    const { id_sensor, historico } = req.params;
    console.log(`Consulta histórica (MongoDB) - Sensor: ${id_sensor}, Opción: ${historico}`);

    try {
        const Model = getModel(id_sensor);
        const Config = getModel('config');
        
        let query = {};
        let limit = 0;
        const now = getColombiaDate(); // Nuestra función helper para GMT-5

        // Lógica de filtrado por intervalos
        switch (historico) {
            case '0':
                // Últimos 30 registros sin filtro de tiempo
                limit = 30;
                break;
            case '1':
                // Últimas 23 horas
                const last23h = new Date(now.getTime() - (23 * 60 * 60 * 1000));
                query = { createAt: { $gte: last23h } };
                break;
            case '3':
                // Últimos 30 días
                const last30d = new Date(now.getTime() - (30 * 24 * 60 * 60 * 1000));
                query = { createAt: { $gte: last30d } };
                break;
            default:
                console.warn("Opción de histórico no reconocida");
        }

        /**
         * Ejecución Paralela:
         * Obtenemos la telemetría histórica y la configuración del sensor simultáneamente.
         */
        const [dataRows, configRows] = await Promise.all([
            Model.find(query)
                .sort({ createAt: -1 })
                .limit(limit)
                .lean(),
            Config.find({ id_sensor: id_sensor }).lean()
        ]);

        res.json({
            data: dataRows,
            config: configRows
        });

    } catch (err) {
        console.error(`Error en histórico para ${id_sensor}:`, err);
        res.status(500).send({
            success: false,
            message: 'Error al procesar la consulta histórica en MongoDB',
            error: err.message
        });
    }
};


///getsSensors
exports.getsSensors = async (req, res) => {
    const { sensor_ids, init, end } = req.params;
    const sensorArray = sensor_ids.split(',');
    
    console.log(`Consultando múltiples sensores (MongoDB): ${sensorArray.join(', ')}`);

    try {
        const Config = getModel('config');

        /**
         * 1. Mapeo de Promesas:
         * Creamos un array de promesas. Cada una se encarga de un sensor.
         */
        const sensorPromises = sensorArray.map(async (sensorId) => {
            try {
                const Model = getModel(sensorId);

                // Ejecutamos telemetría y configuración en paralelo para cada sensor individual
                const [dataRows, configRows] = await Promise.all([
                    Model.find({
                        createAt: { 
                            $gte: new Date(init), 
                            $lte: new Date(end) 
                        }
                    })
                    .sort({ createAt: -1 })
                    .lean(),

                    Config.find({ id_sensor: sensorId }).lean()
                ]);

                return {
                    id: sensorId,
                    data: {
                        data: dataRows,
                        config: configRows
                    }
                };
            } catch (err) {
                console.error(`Error procesando sensor ${sensorId}:`, err);
                return { id: sensorId, data: { error: "Error al consultar datos en MongoDB" } };
            }
        });

        /**
         * 2. Resolución Masiva:
         * Promise.all espera a que TODAS las consultas de todos los sensores terminen.
         */
        const allResults = await Promise.all(sensorPromises);

        /**
         * 3. Estructuración de la respuesta:
         * Convertimos el array de resultados de vuelta al objeto que tu frontend espera.
         */
        const results = {};
        allResults.forEach(item => {
            results[item.id] = item.data;
        });

        res.json(results);

    } catch (err) {
        console.error('Error general en getsSensors:', err);
        res.status(500).send({
            success: false,
            message: 'Error al procesar la consulta múltiple en MongoDB',
            error: err.message
        });
    }
};

///getsSensorsAsync - Nueva ruta con procesamiento asíncrono
exports.getsSensorsAsync = async (req, res) => {
    const { sensor_ids, init, end } = req.params;
    const sensorArray = sensor_ids.split(',');
    
    console.log(`Consultando múltiples sensores async (MongoDB): ${sensorArray.join(', ')}`);

    const jobId = createJob(sensor_ids, init, end);
    
    processSensorData(jobId, sensorArray, init, end);
    
    res.json({ 
        success: true, 
        jobId, 
        message: 'Job creado. Consultar /job/:jobId para obtener el resultado' 
    });
};

async function processSensorData(jobId, sensorArray, init, end) {
    updateJob(jobId, { status: 'processing' });
    
    try {
        const Config = getModel('config');
        
        const sensorPromises = sensorArray.map(async (sensorId) => {
            try {
                const Model = getModel(sensorId);

                const [dataRows, configRows] = await Promise.all([
                    Model.find({
                        createAt: { 
                            $gte: new Date(init), 
                            $lte: new Date(end) 
                        }
                    })
                    .sort({ createAt: -1 })
                    .lean(),

                    Config.find({ id_sensor: sensorId }).lean()
                ]);

                return {
                    id: sensorId,
                    data: {
                        data: dataRows,
                        config: configRows
                    }
                };
            } catch (err) {
                console.error(`Error procesando sensor ${sensorId}:`, err);
                return { id: sensorId, data: { error: "Error al consultar datos en MongoDB" } };
            }
        });

        const allResults = await Promise.all(sensorPromises);
        
        const results = {};
        allResults.forEach(item => {
            results[item.id] = item.data;
        });
        
        updateJob(jobId, { 
            status: 'completed', 
            result: results, 
            completedAt: new Date() 
        });
        
    } catch (err) {
        console.error('Error general en processSensorData:', err);
        updateJob(jobId, { 
            status: 'failed', 
            error: err.message 
        });
    }
}

exports.getJobStatus = async (req, res) => {
    const { jobId } = req.params;
    const job = getJob(jobId);
    
    if (!job) {
        return res.status(404).json({ success: false, message: 'Job no encontrado' });
    }
    
    res.json({
        success: true,
        status: job.status,
        result: job.status === 'completed' ? job.result : null,
        error: job.status === 'failed' ? job.error : null,
        createdAt: job.createdAt,
        completedAt: job.completedAt
    });
};


///getAllModulesLastData
exports.getAllModulesLastData = async (req, res) => {
    console.log(`Consulta último dato de todos los módulos (MongoDB)`);
    
    try {
        // 1. Obtenemos el registro central de todos los sensores
        const Registry = getModel('sensors_registry');
        const sensors = await Registry.find().lean();

        console.log(`Encontrados ${sensors.length} sensores en el registro`);

        if (sensors.length === 0) {
            return res.json({ success: true, data: [] });
        }

        // 2. Para cada sensor, buscamos su último dato en su colección específica
        const promises = sensors.map(async (sensor) => {
            try {
                const SensorModel = getModel(sensor.id_sensor);
                
                // Buscamos el registro más reciente (GMT-5)
                const lastData = await SensorModel.findOne()
                    .sort({ createAt: -1 })
                    .lean();

                if (!lastData) {
                    return {
                        module_id: sensor.id_sensor,
                        last_data_timestamp: null,
                        error: 'Colección vacía',
                        sensor_info: sensor
                    };
                }

                return {
                    module_id: sensor.id_sensor,
                    last_data_timestamp: lastData.createAt,
                    last_data_value: lastData,
                    sensor_info: sensor
                };

            } catch (error) {
                console.error(`Error en sensor ${sensor.id_sensor}:`, error.message);
                return {
                    module_id: sensor.id_sensor,
                    last_data_timestamp: null,
                    error: error.message,
                    sensor_info: sensor
                };
            }
        });

        // 3. Resolvemos todas las consultas en paralelo
        const results = await Promise.all(promises);

        // 4. Clasificamos resultados para las estadísticas
        const validModules = results.filter(m => m.last_data_timestamp !== null && !m.error);
        const modulesWithErrors = results.filter(m => m.last_data_timestamp === null || m.error);

        console.log(`Válidos: ${validModules.length}, Errores: ${modulesWithErrors.length}`);

        // 5. Respuesta formateada para el servicio de monitoreo
        res.json({
            success: true,
            data: validModules.map(m => ({
                module_id: m.module_id,
                last_data_timestamp: m.last_data_timestamp,
                sensor_info: m.sensor_info
            })),
            stats: {
                total_sensors: sensors.length,
                valid_modules: validModules.length,
                error_modules: modulesWithErrors.length
            }
        });

    } catch (error) {
        console.error('Error general en getAllModulesLastData:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor en MongoDB',
            error: error.message
        });
    }
};


///getAllModulesLastDataOptimized
exports.getAllModulesLastDataOptimized = async (req, res) => {
    console.log(`[${getColombiaDate().toISOString()}] Consultando módulos (Optimizado para MongoDB)`);

    try {
        // 1. Obtener el inventario central de sensores
        const Registry = getModel('sensors_registry');
        const sensors = await Registry.find().sort({ id_sensor: 1 }).lean();

        console.log(`Total de sensores detectados: ${sensors.length}`);

        if (sensors.length === 0) {
            return res.json({ success: true, data: [], message: 'No hay sensores configurados' });
        }

        // 2. Lógica de Procesamiento por Lotes (Batching)
        const BATCH_SIZE = 10;
        const allResults = [];
        
        for (let i = 0; i < sensors.length; i += BATCH_SIZE) {
            const batch = sensors.slice(i, i + BATCH_SIZE);
            console.log(`Procesando lote ${Math.floor(i / BATCH_SIZE) + 1} de ${Math.ceil(sensors.length / BATCH_SIZE)}`);

            // Procesamos el lote actual en paralelo
            const batchPromises = batch.map(async (sensor) => {
                try {
                    const SensorModel = getModel(sensor.id_sensor);
                    
                    // Consulta optimizada: solo el timestamp del último registro
                    const lastData = await SensorModel.findOne({}, { createAt: 1 })
                        .sort({ createAt: -1 })
                        .lean();

                    if (!lastData) {
                        return { 
                            module_id: sensor.id_sensor, 
                            success: false, 
                            error: 'Sin datos',
                            sensor_info: sensor 
                        };
                    }

                    return {
                        module_id: sensor.id_sensor,
                        success: true,
                        last_data_timestamp: lastData.createAt,
                        sensor_info: sensor
                    };

                } catch (error) {
                    return {
                        module_id: sensor.id_sensor,
                        success: false,
                        error: error.message,
                        sensor_info: sensor
                    };
                }
            });

            const batchResults = await Promise.all(batchPromises);
            allResults.push(...batchResults);

            // Pequeña pausa de 100ms entre lotes para liberar el event loop
            if (i + BATCH_SIZE < sensors.length) {
                await new Promise(resolve => setTimeout(resolve, 100));
            }
        }

        // 3. Generación de Estadísticas
        const validModules = allResults.filter(r => r.success);
        const errorModules = allResults.filter(r => !r.success);

        const stats = {
            total: allResults.length,
            success: validModules.length,
            errors: errorModules.length,
            error_types: {}
        };

        // Conteo de tipos de errores
        errorModules.forEach(m => {
            const type = m.error || 'Desconocido';
            stats.error_types[type] = (stats.error_types[type] || 0) + 1;
        });

        // 4. Formatear Respuesta Final
        res.json({
            success: true,
            data: validModules.map(m => ({
                module_id: m.module_id,
                last_data_timestamp: m.last_data_timestamp,
                sensor_info: m.sensor_info
            })),
            stats: stats,
            timestamp: getColombiaDate().toISOString()
        });

    } catch (error) {
        console.error('Error general en getAllModulesLastDataOptimized:', error);
        res.status(500).json({
            success: false,
            message: 'Error interno del servidor en MongoDB',
            error: error.message,
            timestamp: getColombiaDate().toISOString()
        });
    }
};


///getAllModulesLastDataParallel
exports.getAllModulesLastDataParallel = async (req, res) => {
    console.log(`[${getColombiaDate().toISOString()}] Iniciando consulta paralela (MongoDB)`);

    try {
        // 1. Obtener el listado de sensores del registro central
        const Registry = getModel('sensors_registry');
        const sensors = await Registry.find({}, 'id_sensor ip type createdAt').lean();

        if (!sensors || sensors.length === 0) {
            return res.json({
                success: true,
                data: [],
                message: 'No hay sensores configurados'
            });
        }

        // 2. Función helper optimizada para MongoDB
        const querySensor = async (sensor) => {
            try {
                const SensorModel = getModel(sensor.id_sensor);
                
                // Usamos findOne con proyección para traer solo el timestamp
                const lastRecord = await SensorModel.findOne({}, { createAt: 1 })
                    .sort({ createAt: -1 })
                    .lean();

                if (lastRecord) {
                    return {
                        module_id: sensor.id_sensor,
                        success: true,
                        last_data_timestamp: lastRecord.createAt,
                        sensor_info: sensor
                    };
                } else {
                    return {
                        module_id: sensor.id_sensor,
                        success: false,
                        error: 'Tabla vacía',
                        sensor_info: sensor
                    };
                }
            } catch (err) {
                return {
                    module_id: sensor.id_sensor,
                    success: false,
                    error: 'Error de acceso a colección',
                    sensor_info: sensor
                };
            }
        };

        // 3. Control de Concurrencia Dinámica
        const MAX_CONCURRENT = 15; 
        const results = [];
        const executing = [];
        
        for (const sensor of sensors) {
            // Creamos la promesa de la consulta
            const p = querySensor(sensor).then(result => {
                results.push(result);
                // Una vez termina, se elimina de la lista de ejecución para liberar espacio
                executing.splice(executing.indexOf(p), 1);
            });
            
            executing.push(p);
            
            // Si alcanzamos el límite de 15, esperamos a que la más rápida termine (Promise.race)
            if (executing.length >= MAX_CONCURRENT) {
                await Promise.race(executing);
            }
        }
        
        // Esperamos a que las últimas consultas en curso finalicen
        await Promise.all(executing);

        // 4. Formatear y enviar respuesta
        const validModules = results.filter(r => r.success);
        
        res.json({
            success: true,
            data: validModules.map(m => ({
                module_id: m.module_id,
                last_data_timestamp: m.last_data_timestamp
            })),
            stats: {
                total: sensors.length,
                success: validModules.length,
                failed: results.length - validModules.length
            },
            execution_time: getColombiaDate().toISOString()
        });

    } catch (error) {
        console.error('Error en getAllModulesLastDataParallel (MongoDB):', error);
        res.status(500).json({
            success: false,
            message: 'Error del servidor en la consulta paralela',
            error: error.message
        });
    }
};


///getActiveModulesLastData
exports.getActiveModulesLastData = async (req, res) => {
    console.log(`[${getColombiaDate().toISOString()}] Filtrando módulos activos (24h)`);

    try {
        // 1. Obtener todos los sensores del registro central
        const Registry = getModel('sensors_registry');
        const allSensors = await Registry.find({}, 'id_sensor').lean();

        // 2. Definir el punto de corte (24 horas atrás) en GMT-5
        const now = getColombiaDate();
        const cutoff = new Date(now.getTime() - (24 * 60 * 60 * 1000));

        // Limitamos a 100 sensores para mantener la lógica original del script
        const sensorSelection = allSensors.slice(0, 100);

        /**
         * 3. Procesamiento Eficiente:
         * En MongoDB podemos combinar la verificación de actividad y la obtención del dato.
         * Si findOne() devuelve un resultado con el filtro de tiempo, el sensor está activo.
         */
        const promises = sensorSelection.map(async (sensor) => {
            try {
                const Model = getModel(sensor.id_sensor);

                // Buscamos el último registro que sea mayor al cutoff
                const lastRecord = await Model.findOne({
                    createAt: { $gt: cutoff } 
                })
                .sort({ createAt: -1 })
                .select('createAt') // Solo traemos el timestamp para ahorrar ancho de banda
                .lean();

                if (lastRecord) {
                    return {
                        module_id: sensor.id_sensor,
                        last_data_timestamp: lastRecord.createAt
                    };
                }
                return null; // Sensor inactivo en las últimas 24h
            } catch (err) {
                console.error(`Error verificando actividad del sensor ${sensor.id_sensor}:`, err.message);
                return null;
            }
        });

        // 4. Resolvemos todas las comprobaciones en paralelo
        const results = await Promise.all(promises);
        
        // Filtramos los nulos (sensores inactivos o con errores)
        const activeResults = results.filter(r => r !== null);

        // 5. Respuesta con estadísticas
        res.json({
            success: true,
            data: activeResults,
            active_sensors: activeResults.length,
            total_sensors: allSensors.length
        });

    } catch (error) {
        console.error('Error en getActiveModulesLastData (MongoDB):', error);
        res.status(500).json({
            success: false,
            message: 'Error al filtrar módulos activos',
            error: error.message
        });
    }
};


///getAlertHistory
exports.getAlertHistory = async (req, res) => {
    const { id_sensor } = req.params;
    const { limit = 50 } = req.query;
    
    try {
        const AlertHistory = getModel('alert_history');
        
        let query = {};
        if (id_sensor) {
            query.id_sensor = id_sensor;
        }
        
        const alerts = await AlertHistory.find(query)
            .sort({ detectedAt: -1 })
            .limit(parseInt(limit))
            .lean();
        
        res.json({
            success: true,
            count: alerts.length,
            data: alerts
        });
        
    } catch (error) {
        console.error('Error en getAlertHistory:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener historial de alertas',
            error: error.message
        });
    }
};
