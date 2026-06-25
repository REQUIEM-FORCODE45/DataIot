const initializeDatabase = (connection, callback) => {
  const checkTableQuery = `
    SELECT COUNT(*) as count 
    FROM information_schema.tables 
    WHERE table_schema = DATABASE() 
    AND table_name = 't_config'
  `;

  connection.query(checkTableQuery, (err, results) => {
    if (err) {
      console.error('Error al verificar la tabla:', err);
      return callback(err);
    }

    if (results[0].count === 0) {
      const createTableQuery = `
        CREATE TABLE t_config (
          id INT AUTO_INCREMENT PRIMARY KEY,
          id_sensor VARCHAR(50) NOT NULL,
          maximo VARCHAR(50),
          minimo VARCHAR(50),
          value VARCHAR(50),
          alert BOOLEAN DEFAULT FALSE,
          observacion VARCHAR(255),
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
      `;

      connection.query(createTableQuery, (err) => {
        if (err) {
          console.error('Error al crear la tabla t_config:', err);
          return callback(err);
        }
        
        console.log('✅ Tabla t_config creada exitosamente');
        callback(null, true);
      });
    } else {
      console.log('✅ Tabla t_config ya existe');
      callback(null, false);
    }
  });
};

module.exports = { initializeDatabase };