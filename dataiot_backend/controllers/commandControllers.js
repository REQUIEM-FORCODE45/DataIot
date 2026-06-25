// exports.getAllSensors = async (req, res) => {
//   console.log('get all sensors')
//   req.getConnection((err, conn) => {
//     if(err) return res.send(err)
//     conn.query('SELECT * FROM sensors', (err, rows) => {
//       if(err) return res.send(err)
//       res.json(rows)
//     })
//   })
// }

exports.getAllSensors = async (req, res) => {
  console.log('get all sensors renew, with last time')
  req.getConnection((err, conn) => {
    if(err) return res.send(err)
    conn.query(`
      SELECT s.id_sensor, s.type, st.ip, st.createdAt FROM sensors s 
        JOIN start st ON s.id_sensor = st.id_sensor 
        WHERE st.createdAt = (SELECT MAX(createdAt) 
          FROM start WHERE id_sensor = s.id_sensor) 
        ORDER BY st.createdAt DESC;`,
    (err, rows) => {
      if(err) return res.send(err)
      res.json(rows)
    })
  })
}

exports.addDataAmb = async (req, res) => {
  console.log(`post data ambiente - id: ${req.body.id_sensor}`)
  // console.log(req.body)
  let data = {
    value1: req.body.value1,
    value2: req.body.value2,
    value3: req.body.value3,
    value4: req.body.value4,
  }
  req.getConnection((err, conn) => {
    if(err) return res.send(err)
    conn.query(`INSERT INTO ${req.body.id_sensor} set ?`, [data],(err, rows) => {
      if(err) return res.send(err)
      res.send('datos de AMBIENTE registrados con exito')
    })
  })
}

exports.addDataTemp = async (req, res) => {
  console.log('post SENSOR TEMPERATURA')
  console.log(req.body)
  let data = {
    temp: req.body.temp
  }
  req.getConnection((err, conn) => {
    if(err) return res.send(err)
    conn.query(`INSERT INTO ${req.body.id_sensor} set ?`, [data],(err, rows) => {
      if(err){
        console.log(err)
        return res.send(err)
      }
      console.log('exito!')
      res.status(200).send({response: 'datos de TEMPERATURA registrados con exito'}) // without status code - normal response 
      // res.status(201).send('$34567fff$') // with status code 201 - update pasword
      // res.status(202).send('$34567fff$') // with status code 202 - update SSID
      // res.status(203).send('$34567fff$') // with status code 203 - update server url
    })
  })
}

exports.table_sensor = async (req, res, next) => {
  console.log('in search db sensor')
  console.log(req.body)
  console.log("-----------------------------")

  await req.getConnection(async (err, conn) => {
    if(err) return res.send(err)
    // Consulta existencia del sensor

    await conn.query('SELECT * FROM sensors WHERE id_sensor = ?', [req.body.id_sensor], async (err, rows) => {
      if(err) return res.send(err)
      console.log(`rows length 1: ${rows.length}`)

      if(rows.length == 0){
        // Si rows es igual a 0 se registra como nuevo sensor 
        console.log(req.body)
        await conn.query('INSERT INTO sensors set ?', [req.body], async (err, rows) => {
          if(err) {
            console.log(err)
            return res.send(err)
          }
          console.log(`Se registro el nuevo sensor id: ${req.body.id_sensor} - pass creare table`)
          // define tipo de tabla para el sensor

          if(req.body.type == 'ambiente'){
            console.log('creando tabla para sensor tipo ambiente')
            // Create table sensor
            await conn.query(`CREATE TABLE ${req.body.id_sensor} ( id INT NOT NULL AUTO_INCREMENT , value1 INT NOT NULL , value2 FLOAT NOT NULL , value3 INT NOT NULL , value4 FLOAT NOT NULL, createAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP , PRIMARY KEY (id)) ENGINE = InnoDB;`, async (err, rows) => {
              if(err) return res.send(err)
                return next();
            }) // End create table sensor

          } else if(req.body.type == 'temp'){
             // Create table sensor
             console.log('creando tabla para sensor tipo temperatura')
             await conn.query(`CREATE TABLE ${req.body.id_sensor} ( id INT NOT NULL AUTO_INCREMENT , temp FLOAT NOT NULL , createAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP , PRIMARY KEY (id)) ENGINE = InnoDB;`, async (err, rows) => {
              if(err) return res.send(err)
                console.log(err)
                return next();
            }) // End create table sensor
          }

        }) // End consulta nuevo sensor

      } else {
        console.log('sensor registrado, update Ip')
        await conn.query('UPDATE sensors  SET ip = ? WHERE sensors.id_sensor = ?', [req.body.ip, req.body.id_sensor],(err, rows) => {
          if(err) return res.send(err)
            return next();
        })
      }

    })
  })
}

exports.start = async (req, res) => {
  console.log('Start sensor')
  // console.log(req.body)
  let data = {
    'id_sensor': req.body.id_sensor,
    'ip': req.body.ip
  }
  req.getConnection((err, conn) => {
    if(err) return res.send(err)
    conn.query('INSERT INTO start set ?', [data],(err, rows) => {
      if(err) return res.send(err)
      res.status(201).send('info start register')
    })
  })
}

exports.getSensor = async (req, res) => {
  console.log(`consulta data sensor ${req.params.id_sensor}`)
  let respose = {}
  await req.getConnection( async (err, conn) => {
    if(err) return res.send(err)
    await conn.query(`SELECT * FROM ${req.params.id_sensor} ORDER BY createAt DESC LIMIT 0,${req.params.length}`, async (err, rows) => {
      if(err) return res.send(err)
      respose.data = rows
      conn.query(`SELECT * FROM t_config WHERE id_sensor = ? `, [req.params.id_sensor], (err, rowsc) => {
        if(err) return res.send(err)
        respose.config = rowsc
        res.json(respose)
      })
    })
  })
}

exports.getSensorByTime = async (req, res) => {
  console.log(`consulta data sensor ${req.params.id_sensor} \n desde: ${req.params.init} hasta: ${req.params.end}`)
  let respose = {}
  await req.getConnection( async (err, conn) => {
    if(err) return res.send(err)
    await conn.query(`SELECT * FROM ${req.params.id_sensor} WHERE createAt BETWEEN '${req.params.init}' AND '${req.params.end}' ORDER BY createAt DESC;`, async (err, rows) => {
      if(err) return res.send(err)
      respose.data = rows
      conn.query(`SELECT * FROM t_config WHERE id_sensor = ? `, [req.params.id_sensor], (err, rowsc) => {
        if(err) return res.send(err)
        respose.config = rowsc
        res.json(respose)
      })
    })
  })
}

exports.getSensorConfig = async (req, res) => {
  console.log(`consulta config sensor ${req.params.id_sensor}`)
  req.getConnection((err, conn) => {
    if(err) return res.send(err)
    conn.query(`SELECT * FROM config WHERE id_sensor = ? `, [req.params.id_sensor], (err, rows) => {
      if(err) return res.send(err)
      res.json(rows)
    })
  })
}

// config section
exports.setConfig = async (req, res) => {
  console.log(`POST data config - id_sensor: ${req.body.id_sensor}`);
  
  try {
    // Validación básica
    const requiredFields = ['id_sensor', 'value'];
    for (const field of requiredFields) {
      if (!req.body[field]) {
        return res.status(400).json({
          success: false,
          message: `El campo ${field} es requerido`
        });
      }
    }

    // Obtener conexión de forma asíncrona
    const connection = await new Promise((resolve, reject) => {
      req.getConnection((err, conn) => {
        if (err) reject(err);
        else resolve(conn);
      });
    });

    const configData = {
      id_sensor: req.body.id_sensor,
      maximo: req.body.maximo || null,
      minimo: req.body.minimo || null,
      value: req.body.value,
      alert: req.body.alert === true || req.body.alert === 'true' || req.body.alert === 1,
      observacion: req.body.observacion || ''
    };

    let result;
    // Crear nuevo
    result = await new Promise((resolve, reject) => {
      connection.query(
        'INSERT INTO t_config SET ?',
        [configData],
        (err, res) => err ? reject(err) : resolve({...res, action: 'created'})
      );
    });
    

    console.log(`Configuración ${result.action} para sensor: ${req.body.id_sensor}`);
    
    res.json({
      success: true,
      message: `Configuración ${result.action === 'created' ? 'registrada' : 'actualizada'} con éxito`,
      action: result.action,
      data: configData
    });

  } catch (error) {
    console.error('Error en setConfig:', error);
    res.status(500).json({
      success: false,
      message: 'Error del servidor',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

exports.deleteConfigById = async (req, res) => {
  const { id } = req.params;
  
  console.log(`DELETE config - id: ${id}`);
  
  try {
    // Validar que se proporcione un ID
    if (!id) {
      return res.status(400).json({
        success: false,
        message: 'Se requiere el parámetro ID'
      });
    }

    // Obtener conexión
    const connection = await new Promise((resolve, reject) => {
      req.getConnection((err, conn) => {
        if (err) reject(err);
        else resolve(conn);
      });
    });

    // Verificar si la configuración existe antes de eliminar
    const [configExists] = await new Promise((resolve, reject) => {
      connection.query(
        'SELECT id_sensor FROM t_config WHERE id = ?',
        [id],
        (err, results) => {
          if (err) reject(err);
          else resolve(results);
        }
      );
    });

    if (!configExists) {
      return res.status(404).json({
        success: false,
        message: 'Configuración no encontrada'
      });
    }

    // Eliminar la configuración
    const result = await new Promise((resolve, reject) => {
      connection.query(
        'DELETE FROM t_config WHERE id = ?',
        [id],
        (err, result) => {
          if (err) reject(err);
          else resolve(result);
        }
      );
    });

    console.log(`Configuración eliminada - ID: ${id}, Sensor: ${configExists.id_sensor}`);

    res.json({
      success: true,
      message: 'Configuración eliminada correctamente',
      deletedId: id,
      deletedSensor: configExists.id_sensor
    });

  } catch (error) {
    console.error('Error en deleteConfigById:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error.message
    });
  }
};

exports.getConfigsByModule = async (req, res) => {
  const { id_sensor } = req.params;
  
  console.log(`GET configs for module: ${id_sensor}`);
  
  try {
    // Validar parámetro
    if (!id_sensor) {
      return res.status(400).json({
        success: false,
        message: 'Se requiere el parámetro id_sensor'
      });
    }

    // Obtener conexión
    const connection = await new Promise((resolve, reject) => {
      req.getConnection((err, conn) => {
        if (err) reject(err);
        else resolve(conn);
      });
    });

    // Buscar configuraciones por módulo (id_sensor)
    // Puedes ajustar el LIKE según cómo nombres tus módulos
    const configs = await new Promise((resolve, reject) => {
      connection.query(
        `SELECT *
         FROM t_config 
         WHERE id_sensor LIKE ? 
         ORDER BY value`,
        [`%${id_sensor}%`],
        (err, results) => {
          if (err) reject(err);
          else resolve(results);
        }
      );
    });

    console.log(`Configuraciones encontradas para ${id_sensor}: ${configs.length}`);

    if (configs.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No se encontraron configuraciones para este módulo',
        id_sensor: id_sensor
      });
    }

    res.json({
      success: true,
      count: configs.length,
      id_sensor: id_sensor,
      data: configs
    });

  } catch (error) {
    console.error('Error en getConfigsByModule:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener las configuraciones del módulo',
      error: error.message
    });
  }
};

// End config section

exports.getLastDataSensor = async (req, res) => {
  console.log(`consulta ultimo dato sensor ${req.params.id_sensor}`)
  let data = {}
  await req.getConnection( async (err, conn) => {
    if(err) return res.send(err)
    await conn.query(`SELECT * FROM ${req.params.id_sensor} ORDER BY createAt DESC LIMIT 0,1`, async (err, rows) => {
      if(err) return res.send(err)
      data.data = rows
      conn.query(`SELECT * FROM config WHERE id_sensor = ? `, [req.params.id_sensor], (err, rowsc) => {
        if(err) return res.send(err)
        data.config = rowsc
        res.json(data)
      })
    })
  })
}

exports.getHistorico = async (req, res) => {
  console.log(`consulta data historico ${req.params.historico} - sensor Id: ${req.params.id_sensor}`)
  let data = {}
  let consulta = ''

  if ( req.params.historico == '0' ){
    consulta = `SELECT * FROM ${req.params.id_sensor} ORDER BY createAt DESC LIMIT 0,30`
  }
  else if(req.params.historico == '1'){
    consulta = `SELECT * FROM ${req.params.id_sensor} WHERE createAt BETWEEN DATE_SUB(NOW(), INTERVAL 23 HOUR) AND NOW()`
  } 
  else if( req.params.historico == '3' ){
    consulta = `select * from ${req.params.id_sensor} WHERE DATE_SUB(CURDATE(),INTERVAL 30 DAY) AND NOW()`
  }
  
  await req.getConnection( async (err, conn) => {
    if(err) return res.send(err)
    await conn.query(consulta, async (err, rows) => {
      if(err) return res.send(err)
      data.data = rows
      conn.query(`SELECT * FROM config WHERE id_sensor = ? `, [req.params.id_sensor], (err, rowsc) => {
        if(err) return res.send(err)
        data.config = rowsc
        res.json(data)
      })
    })
  })
}

exports.getsSensors = async (req, res) => {
  const { sensor_ids, length } = req.params;
  const sensorArray = sensor_ids.split(',');
  
  console.log(`Consultando datos para sensores: ${sensorArray.join(', ')}`);

  req.getConnection((err, conn) => {
    if (err) return res.status(500).send(err);

    const results = {};
    let completed = 0;

    sensorArray.forEach(sensorId => {
      // Consulta datos del sensor
      conn.query(
        `SELECT * FROM ${sensorId} WHERE createAt BETWEEN '${req.params.init}' AND '${req.params.end}' ORDER BY createAt DESC;`,
        (err, dataRows) => {
          if (err) {
            console.error(`Error en datos de ${sensorId}:`, err);
            results[sensorId] = { error: `Error al consultar datos` };
            return checkComplete();
          }

          // Consulta configuración del sensor
          conn.query(
            `SELECT * FROM config WHERE id_sensor = ?`,
            [sensorId],
            (err, configRows) => {
              if (err) {
                console.error(`Error en config de ${sensorId}:`, err);
                results[sensorId] = { error: `Error al consultar configuración` };
              } else {
                results[sensorId] = {
                  data: dataRows,
                  config: configRows
                };
              }
              checkComplete();
            }
          );
        }
      );
    });

    function checkComplete() {
      completed++;
      if (completed === sensorArray.length) {
        res.json(results);
      }
    }
  });
};

// En tu controlador o archivo de rutas
exports.getAllModulesLastData = async (req, res) => {
  console.log(`Consulta último dato de todos los módulos`);
  
  try {
    let allModulesData = [];
    
    await req.getConnection(async (err, conn) => {
      if (err) {
        console.error('Error obteniendo conexión:', err);
        return res.status(500).json({
          success: false,
          message: 'Error de conexión a la base de datos'
        });
      }

      // 1. Obtener todos los sensores de la tabla sensors
      await conn.query(`SELECT * FROM sensors`, async (err, sensors) => {
        if (err) {
          console.error('Error consultando tabla sensors:', err);
          return res.status(500).json({
            success: false,
            message: 'Error consultando sensores'
          });
        }

        console.log(`Encontrados ${sensors.length} sensores`);

        // Si no hay sensores, retornar array vacío
        if (sensors.length === 0) {
          return res.json({
            success: true,
            data: []
          });
        }

        // 2. Para cada sensor, obtener el último dato
        const promises = sensors.map(sensor => {
          return new Promise(async (resolve) => {
            try {
              // Consultar el último dato de la tabla específica del sensor
              const query = `SELECT * FROM \`${sensor.id_sensor}\` ORDER BY createAt DESC LIMIT 1`;
              
              await conn.query(query, async (err, rows) => {
                if (err) {
                  console.error(`Error consultando tabla ${sensor.id_sensor}:`, err.message);
                  
                  // Si la tabla no existe, crear un objeto con error
                  const moduleData = {
                    module_id: sensor.id_sensor,
                    last_data_timestamp: null,
                    error: 'Tabla no encontrada o sin datos',
                    sensor_info: {
                      ip: sensor.ip,
                      type: sensor.type,
                      createdAt: sensor.createdAt
                    }
                  };
                  
                  resolve(moduleData);
                  return;
                }

                // Si hay datos
                if (rows && rows.length > 0) {
                  const lastData = rows[0];
                  const moduleData = {
                    module_id: sensor.id_sensor,
                    last_data_timestamp: lastData.createAt || lastData.createdAt || lastData.timestamp,
                    last_data_value: lastData, // Incluir todos los datos del último registro
                    sensor_info: {
                      ip: sensor.ip,
                      type: sensor.type,
                      createdAt: sensor.createdAt
                    }
                  };
                  
                  resolve(moduleData);
                } else {
                  // Tabla existe pero no tiene datos
                  const moduleData = {
                    module_id: sensor.id_sensor,
                    last_data_timestamp: null,
                    error: 'Tabla vacía',
                    sensor_info: {
                      ip: sensor.ip,
                      type: sensor.type,
                      createdAt: sensor.createdAt
                    }
                  };
                  
                  resolve(moduleData);
                }
              });
            } catch (error) {
              console.error(`Error procesando sensor ${sensor.id_sensor}:`, error);
              
              const moduleData = {
                module_id: sensor.id_sensor,
                last_data_timestamp: null,
                error: error.message,
                sensor_info: {
                  ip: sensor.ip,
                  type: sensor.type,
                  createdAt: sensor.createdAt
                }
              };
              
              resolve(moduleData);
            }
          });
        });

        // 3. Esperar todas las consultas
        Promise.all(promises)
          .then(results => {
            // Filtrar solo los módulos que tienen datos válidos
            const validModules = results.filter(module => 
              module.last_data_timestamp !== null && !module.error
            );
            
            const modulesWithErrors = results.filter(module => 
              module.last_data_timestamp === null || module.error
            );

            console.log(`Módulos con datos válidos: ${validModules.length}`);
            console.log(`Módulos con errores/sin datos: ${modulesWithErrors.length}`);

            // Registrar errores si los hay
            if (modulesWithErrors.length > 0) {
              console.log('Módulos con problemas:');
              modulesWithErrors.forEach(module => {
                console.log(`  - ${module.module_id}: ${module.error || 'Sin datos'}`);
              });
            }

            // 4. Retornar los datos en el formato esperado por el servicio de monitoreo
            const formattedData = validModules.map(module => ({
              module_id: module.module_id,
              last_data_timestamp: module.last_data_timestamp,
              sensor_info: module.sensor_info
            }));

            res.json({
              success: true,
              data: formattedData,
              stats: {
                total_sensors: sensors.length,
                valid_modules: validModules.length,
                error_modules: modulesWithErrors.length
              }
            });
          })
          .catch(error => {
            console.error('Error en Promise.all:', error);
            res.status(500).json({
              success: false,
              message: 'Error procesando sensores',
              error: error.message
            });
          });
      });
    });
  } catch (error) {
    console.error('Error general en getAllModulesLastData:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error.message
    });
  }
};

// Versión optimizada para manejar muchos sensores sin sobrecargar MySQL
exports.getAllModulesLastDataOptimized = async (req, res) => {
  console.log(`[${new Date().toISOString()}] Consultando datos de todos los módulos (optimizada)`);
  
  try {
    let allModulesData = [];
    
    await req.getConnection(async (err, conn) => {
      if (err) {
        console.error('Error obteniendo conexión:', err);
        return res.status(500).json({
          success: false,
          message: 'Error de conexión a la base de datos'
        });
      }

      // 1. Obtener todos los sensores
      await conn.query(`SELECT id_sensor, ip, type, createdAt FROM sensors ORDER BY id_sensor`, async (err, sensors) => {
        if (err) {
          console.error('Error consultando tabla sensors:', err);
          return res.status(500).json({
            success: false,
            message: 'Error consultando sensores'
          });
        }

        console.log(`Total de sensores en sistema: ${sensors.length}`);

        if (sensors.length === 0) {
          return res.json({
            success: true,
            data: [],
            message: 'No hay sensores configurados'
          });
        }

        // 2. Función para procesar un lote de sensores
        const processBatch = async (batchSensors) => {
          const batchResults = [];
          
          for (const sensor of batchSensors) {
            try {
              // Consulta optimizada - solo necesitamos el timestamp más reciente
              const query = `SELECT createAt FROM \`${sensor.id_sensor}\` ORDER BY createAt DESC LIMIT 1`;
              
              const result = await new Promise((resolve, reject) => {
                conn.query(query, (err, rows) => {
                  if (err) {
                    // Tabla no existe o error de acceso
                    resolve({
                      module_id: sensor.id_sensor,
                      success: false,
                      error: err.code === 'ER_NO_SUCH_TABLE' ? 'Tabla no existe' : err.message
                    });
                  } else if (rows && rows.length > 0) {
                    resolve({
                      module_id: sensor.id_sensor,
                      success: true,
                      last_data_timestamp: rows[0].createAt
                    });
                  } else {
                    resolve({
                      module_id: sensor.id_sensor,
                      success: false,
                      error: 'Tabla vacía'
                    });
                  }
                });
              });

              batchResults.push({
                ...result,
                sensor_info: {
                  ip: sensor.ip,
                  type: sensor.type,
                  createdAt: sensor.createdAt
                }
              });

            } catch (error) {
              console.error(`Error procesando sensor ${sensor.id_sensor}:`, error);
              batchResults.push({
                module_id: sensor.id_sensor,
                success: false,
                error: error.message,
                sensor_info: {
                  ip: sensor.ip,
                  type: sensor.type,
                  createdAt: sensor.createdAt
                }
              });
            }
          }
          
          return batchResults;
        };

        // 3. Procesar en lotes para no sobrecargar MySQL
        const BATCH_SIZE = 10; // Consultar 10 sensores a la vez
        const batches = [];
        
        for (let i = 0; i < sensors.length; i += BATCH_SIZE) {
          batches.push(sensors.slice(i, i + BATCH_SIZE));
        }

        console.log(`Procesando en ${batches.length} lotes de ${BATCH_SIZE} sensores cada uno`);

        // 4. Procesar cada lote secuencialmente
        const allResults = [];
        let batchNumber = 1;
        
        for (const batch of batches) {
          console.log(`Procesando lote ${batchNumber}/${batches.length}`);
          const batchResults = await processBatch(batch);
          allResults.push(...batchResults);
          batchNumber++;
          
          // Pequeña pausa entre lotes
          if (batchNumber < batches.length) {
            await new Promise(resolve => setTimeout(resolve, 100));
          }
        }

        // 5. Formatear respuesta
        const validModules = allResults.filter(r => r.success);
        const errorModules = allResults.filter(r => !r.success);

        // Crear estadísticas
        const stats = {
          total: allResults.length,
          success: validModules.length,
          errors: errorModules.length,
          error_types: {}
        };

        // Contar tipos de errores
        errorModules.forEach(module => {
          const errorType = module.error || 'Desconocido';
          stats.error_types[errorType] = (stats.error_types[errorType] || 0) + 1;
        });

        // Formatear datos válidos para el servicio de monitoreo
        const formattedData = validModules.map(module => ({
          module_id: module.module_id,
          last_data_timestamp: module.last_data_timestamp,
          sensor_info: module.sensor_info
        }));

        // 6. Retornar respuesta
        res.json({
          success: true,
          data: formattedData,
          stats: stats,
          timestamp: new Date().toISOString()
        });

        // 7. Log detallado (opcional)
        if (errorModules.length > 0) {
          console.warn(`Módulos con errores: ${errorModules.length}`);
          errorModules.slice(0, 5).forEach(module => { // Mostrar solo primeros 5
            console.warn(`  - ${module.module_id}: ${module.error}`);
          });
          if (errorModules.length > 5) {
            console.warn(`  ... y ${errorModules.length - 5} más`);
          }
        }
      });
    });
  } catch (error) {
    console.error('Error general en getAllModulesLastDataOptimized:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor',
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
};

// Usando async/await con control de concurrencia
exports.getAllModulesLastDataParallel = async (req, res) => {
  console.log(`[${new Date().toISOString()}] Consulta paralela de módulos`);
  
  try {
    await req.getConnection(async (err, conn) => {
      if (err) throw err;

      // 1. Obtener sensores
      const sensors = await new Promise((resolve, reject) => {
        conn.query('SELECT id_sensor, ip, type, createdAt FROM sensors', (err, results) => {
          if (err) reject(err);
          else resolve(results);
        });
      });

      if (!sensors || sensors.length === 0) {
        return res.json({
          success: true,
          data: [],
          message: 'No hay sensores configurados'
        });
      }

      // 2. Función helper para consultar un sensor
      const querySensor = (sensor) => {
        return new Promise((resolve) => {
          const query = `SELECT MAX(createAt) as last_timestamp FROM \`${sensor.id_sensor}\``;
          
          conn.query(query, (err, results) => {
            if (err) {
              // Si es error de tabla no existe, usar consulta alternativa
              if (err.code === 'ER_NO_SUCH_TABLE') {
                // Intentar con diferentes nombres de columna
                const altQuery = `SELECT MAX(createdAt) as last_timestamp FROM \`${sensor.id_sensor}\``;
                conn.query(altQuery, (altErr, altResults) => {
                  if (altErr) {
                    resolve({
                      module_id: sensor.id_sensor,
                      success: false,
                      error: 'Tabla no accesible',
                      sensor_info: sensor
                    });
                  } else if (altResults[0].last_timestamp) {
                    resolve({
                      module_id: sensor.id_sensor,
                      success: true,
                      last_data_timestamp: altResults[0].last_timestamp,
                      sensor_info: sensor
                    });
                  } else {
                    resolve({
                      module_id: sensor.id_sensor,
                      success: false,
                      error: 'Sin datos',
                      sensor_info: sensor
                    });
                  }
                });
              } else {
                resolve({
                  module_id: sensor.id_sensor,
                  success: false,
                  error: err.message,
                  sensor_info: sensor
                });
              }
            } else if (results[0].last_timestamp) {
              resolve({
                module_id: sensor.id_sensor,
                success: true,
                last_data_timestamp: results[0].last_timestamp,
                sensor_info: sensor
              });
            } else {
              resolve({
                module_id: sensor.id_sensor,
                success: false,
                error: 'Tabla vacía',
                sensor_info: sensor
              });
            }
          });
        });
      };

      // 3. Control de concurrencia
      const MAX_CONCURRENT = 15; // Máximo de consultas simultáneas
      const results = [];
      const executing = [];
      
      for (const sensor of sensors) {
        const p = querySensor(sensor).then(result => {
          results.push(result);
          // Remover de la lista de ejecución
          executing.splice(executing.indexOf(p), 1);
        });
        
        executing.push(p);
        
        // Si alcanzamos el máximo concurrente, esperar
        if (executing.length >= MAX_CONCURRENT) {
          await Promise.race(executing);
        }
      }
      
      // Esperar las consultas restantes
      await Promise.all(executing);

      // 4. Procesar resultados
      const validModules = results.filter(r => r.success);
      const formattedData = validModules.map(module => ({
        module_id: module.module_id,
        last_data_timestamp: module.last_data_timestamp
      }));

      // 5. Retornar respuesta
      res.json({
        success: true,
        data: formattedData,
        stats: {
          total: sensors.length,
          success: validModules.length,
          failed: results.length - validModules.length
        },
        execution_time: new Date().toISOString()
      });
    });
  } catch (error) {
    console.error('Error en getAllModulesLastDataParallel:', error);
    res.status(500).json({
      success: false,
      message: 'Error del servidor',
      error: error.message
    });
  }
};

// Para optimizar, puedes crear un endpoint que solo revise sensores que han tenido datos en las últimas 24h
exports.getActiveModulesLastData = async (req, res) => {
  try {
    await req.getConnection(async (err, conn) => {
      if (err) throw err;

      // Primero obtener sensores que han tenido datos recientemente
      const activeSensors = [];
      const allSensors = await new Promise((resolve, reject) => {
        conn.query('SELECT id_sensor FROM sensors', (err, results) => {
          if (err) reject(err);
          else resolve(results);
        });
      });

      // Verificar cuáles han tenido datos en las últimas 24h
      const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
      
      for (const sensor of allSensors.slice(0, 100)) { // Limitar a 100 sensores
        const query = `SELECT MAX(createAt) as last FROM \`${sensor.id_sensor}\` WHERE createAt > ?`;
        const result = await new Promise((resolve) => {
          conn.query(query, [cutoff], (err, rows) => {
            if (err || !rows[0].last) resolve(false);
            else resolve(true);
          });
        });
        
        if (result) activeSensors.push(sensor.id_sensor);
      }

      // Ahora obtener datos solo de sensores activos
      const promises = activeSensors.map(id_sensor => {
        return new Promise((resolve) => {
          conn.query(`SELECT createAt FROM \`${id_sensor}\` ORDER BY createAt DESC LIMIT 1`, (err, rows) => {
            if (err || !rows[0]) {
              resolve(null);
            } else {
              resolve({
                module_id: id_sensor,
                last_data_timestamp: rows[0].createAt
              });
            }
          });
        });
      });

      const results = await Promise.all(promises);
      const validResults = results.filter(r => r !== null);

      res.json({
        success: true,
        data: validResults,
        active_sensors: activeSensors.length,
        total_sensors: allSensors.length
      });
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};