const mqtt = require('mqtt');
const mysql = require('mysql');
const {dbOptions} = require("../database/db")
const pool = mysql.createPool(dbOptions);
const connection = require("../database/db2")

class MQTTHandler {
    constructor() {
        this.mqttClient = null;
        this.host = 'mqtt://54.88.234.99';
        this.topic = 'sensor/+/+';
    }

    connect() {
        this.mqttClient = mqtt.connect(this.host);

        this.mqttClient.on('error', (err) => {
            console.error(err);
        });

        this.mqttClient.on('connect', () => {
            console.log('MQTT connected');
            this.mqttClient.subscribe(this.topic);
        });

        this.mqttClient.on('message', async (topic, message) => {
            try {
                const data = JSON.parse(message.toString());
                console.log(`Mensaje recibido en el topic ${topic}:`, data);
                const type_sensor = topic.split('/')[1]
                const id_sensor = topic.split('/')[2]
                console.log(`Tipo de sensor: ${type_sensor}, ID del sensor: ${id_sensor}`);
                if(type_sensor == 'start') {
                    // Verificar y crear tabla si no existe
                    await this.checkAndCreateTable(id_sensor, data, type_sensor);
                    // Insertar datos de inicio del sensor
                    await this.insertSensorStart(id_sensor, data);
                } 
                else if(type_sensor == 'offlinetemp') {
                    console.log(`Sensor ${id_sensor} envia datos de modod offline.`);
                    console.log('data -> ', data);
                    if (!data || !Array.isArray(data)) {
                        console.error('Datos offline no válidos:', data);
                        return;
                    }
                    await this.insertOffline(id_sensor, data);
                } 
                else if(type_sensor == 'temp') {
                    // Insertar datos
                    await this.insertSensorData(id_sensor, data, type_sensor);
                    console.log(`Datos insertados en ${id_sensor}`);
                }
                else if(type_sensor == 'ambiente') {
                    console.log(`Sensor ${id_sensor} envia datos de humedad.`);
                    await this.insertSensorData(id_sensor, data, type_sensor);
                    // Aquí puedes manejar los datos de humedad si es necesario
                }
                else {
                    console.warn(`Tipo de sensor desconocido: ${type_sensor}`);
                }
            } catch (error) {
                console.error('Error procesando mensaje MQTT:', error);
            }
        });
    }

    // Función para verificar y crear tabla
    checkAndCreateTable(tableName, dataSensor, type) {
        return new Promise((resolve, reject) => {
            // Verificar si la tabla existe
            pool.query(`SHOW TABLES LIKE '${tableName}'`, (err, results) => {
                if (err) return reject(err);
                
                if (results.length === 0) {
                    console.log(`Creando tabla para sensor: ${tableName}`);
                    const createQuery = dataSensor.type == 'temp'? `
                        CREATE TABLE ${tableName} (
                        id INT NOT NULL AUTO_INCREMENT,
                        temp FLOAT NOT NULL,
                        createAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                        PRIMARY KEY (id)
                        ) ENGINE = InnoDB;
                    `: 
                    `
                    CREATE TABLE ${tableName} (
                        id INT NOT NULL AUTO_INCREMENT,
                        value1 INT NOT NULL,
                        value2 FLOAT NOT NULL,
                        value3 INT NOT NULL,
                        value4 FLOAT NOT NULL,
                        createAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                        PRIMARY KEY (id)
                        ) ENGINE = InnoDB;
                    `;            
                    
                    pool.query(createQuery, (err) => {
                        if (err) return reject(err);
                        console.log(`Tabla ${tableName} creada exitosamente`);
                        // Agregar el sensor a la base de datos
                        const insertSensorQuery = `INSERT INTO sensors set ?`;
                        // Inserta el sensor en la tabla 'sensors'
                        pool.query(insertSensorQuery, [dataSensor], (err) => {
                            if (err) return reject(err);
                            console.log(`Sensor ${tableName} agregado a la base de datos`);
                            resolve();
                        });
                    });

                } else {
                    resolve();
                }
            });
        });
    }

    // Función para insertar datos de inicio START del sensor
    insertSensorStart(tableName, data) {
        return new Promise((resolve, reject) => {
        const insertData = {
            id_sensor: tableName,
            ip: data.ip,
            // Puedes agregar más campos según necesites
        };
        
        pool.query(`INSERT INTO start SET ?`, insertData, (err, results) => {
            if (err) return reject(err);
            resolve(results);
        });
        });
    }

    // Función para insertar datos
    insertSensorData(tableName, data, type) {
        return new Promise((resolve, reject) => {
            let insertData;
            
            if (type == 'temp') {
                // Si data es un objeto con propiedad temp, usa data.temp
                // Si data es directamente el valor, usa data
                // Si no hay nada, usa null
                const tempValue = (data && typeof data === 'object' && 'temp' in data) 
                    ? data.temp 
                    : (typeof data === 'number' || typeof data === 'string') 
                        ? data 
                        : null;
                
                insertData = { temp: tempValue };
            } else {
                insertData = {
                    value1: data.value1,
                    value2: data.value2,
                    value3: data.value3,
                    value4: data.value4,
                };
            }
            
            pool.query(`INSERT INTO ${tableName} SET ?`, insertData, (err, results) => {
                if (err) return reject(err);
                resolve(results);
            });
        });
    }

    async handleMessage(topic, message) {
        try {
            const data = JSON.parse(message.toString());
            console.log('Datos recibidos via MQTT:', data);
            
            const id_sensor = topic.split('/').pop();
            
            // Prepara los datos para MySQL
            const sensorData = {
                temperatura: data.temp, // asume que el mensaje tiene campo 'temp'
                fecha: new Date() // añade timestamp
            };

            // Ejecuta la consulta
            const query = `INSERT INTO ${id_sensor} SET ?`;
            
            pool.query(query, sensorData, (err, results) => {
                if (err) {
                console.error('Error insertando datos:', err);
                return;
                }
                console.log(`Datos insertados en ${id_sensor}. ID:`, results.insertId);
            });
        } catch (error) {
            console.error('Error procesando mensaje MQTT:', error);
        }
    }

    sendMessage(topic, message) {
        this.mqttClient.publish(topic, message);
    }

    // MODO OFFLINE
    // Función para insertar datos offline (array) con timestamps calculados
    insertOffline(tableName, dataArray) {
        return new Promise(async (resolve, reject) => {
            try {
                if (!Array.isArray(dataArray)) {
                    throw new Error('Los datos offline deben ser un array');
                }

                const now = new Date();
                const totalIntervals = dataArray.length; // si hay 12 datos, serán 12 intervalos de 5 minutos // si termina antes de la hora que debe terminar restar 2
                // Función para formatear a YYYY-MM-DD HH:MM:SS
                const formatMySQLDate = (date) => {
                    return date.toISOString().slice(0, 19).replace('T', ' ');
                };


                for (let i = 0; i < dataArray.length; i++) {
                    const data = dataArray[i];
                    const minutesToSubtract = (totalIntervals - i) * 5;
                    const recordDate = new Date(now.getTime() - (minutesToSubtract * 60 * 1000));
                    
                    // Extraer valor de temp (maneja tanto objetos como valores directos)
                    let tempValue = data.temp || data;
                    
                    // Validar y limpiar el string de temperatura
                    if (typeof tempValue !== 'string') {
                        tempValue = String(tempValue);
                    }

                    const insertData = {
                        temp: tempValue,
                        createAt: formatMySQLDate(recordDate) // Formato MySQL correcto
                    };

                    await new Promise((queryResolve, queryReject) => {
                        pool.query(
                            `INSERT INTO ${tableName} SET ?`, 
                            insertData, 
                            (err, results) => {
                                if (err){
                                    // console.error('Error al insertar datos offline:', err);
                                    // console.log('insertData -> ', insertData);
                                    // console.log('tableName -> ', tableName);
                                  return queryReject(err);  
                                } 
                                queryResolve(results);
                                // console.log('queryResolve -> ', results);
                                // console.log(queryResolve)
                            }
                        );
                    });

                    // console.log(`Insertado dato #${i+1}: ${insertData.temp}°C a las ${insertData.createAt}`);
                    // console.log(insertData)
                }

                resolve({ 
                    success: true, 
                    message: `${dataArray.length} registros insertados`,
                    firstRecordTime: formatMySQLDate(new Date(now.getTime() - (totalIntervals * 5 * 60 * 1000)))
                });
                console.log(`Datos offline insertados en la tabla ${tableName}`);
            } catch (error) {
                console.error('Error en insertOffline:', error);
                reject({
                    success: false,
                    message: 'Error al insertar datos offline',
                    error: error.message
                });
            }
        });
    }
}

module.exports = MQTTHandler;