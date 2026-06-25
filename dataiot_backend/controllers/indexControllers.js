// exports.getHomePage = (req, res) => {
//   res.status(200).render("welcome", { user: false });
// };


exports.getHomePage = async (req, res) => {
  console.log('index controller')
  await req.getConnection(async (err, conn) => {
    if(err){
      console.log(err)
      return res.status(200).render("welcome", {user: false, message: err})
    } 
    await conn.query(`SHOW TABLES LIKE 'sensors'`, async (err, rows) => {
        if(err){
          console.log(err)
          return res.status(200).render("welcome", {user: false, message: err})
        } 
        if(rows.length != 0){
            console.log(`tabla sensores: ${rows.length}`)
            res.status(200).render("welcome", { user: false, message: 'tabla de sensores ya existe' })
        } else{
            console.log('creando tabla de sensores')
            await conn.query(`CREATE TABLE sensors ( id INT NOT NULL AUTO_INCREMENT , id_sensor VARCHAR(50) NOT NULL , ip VARCHAR(20) NOT NULL , type VARCHAR(20) NOT NULL , createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP , PRIMARY KEY (id)) ENGINE = InnoDB;`, async (err, rows) => {
                if(err) return res.status(200).render("welcome", {user: false, message: err})
                console.log('tabla de centros creada correctamente')
                await conn.query(`SHOW TABLES LIKE 'start'`, async (err, rows) => {
                  if(err){
                    console.log(err)
                    return res.status(200).render("welcome", {user: false, message: err})
                  }
                  if(rows.length != 0){
                    console.log(`tabla start: ${rows.length}`)
                    res.status(200).render("welcome", { user: false, message: 'tabla de start ya existe' })
                  } else{
                      console.log('creando tabla de start')
                      await conn.query(`CREATE TABLE start ( id INT NOT NULL AUTO_INCREMENT , id_sensor VARCHAR(20) NOT NULL , ip VARCHAR(20) NOT NULL , createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP , PRIMARY KEY (id)) ENGINE = InnoDB;`, async (err, rows) => {
                          if(err) return res.status(200).render("welcome", {user: false, message: err})
                          await conn.query(`CREATE TABLE config ( id INT NOT NULL AUTO_INCREMENT , id_sensor VARCHAR(20) NOT NULL , value1 VARCHAR(20) NOT NULL , value2 VARCHAR(20) NOT NULL , value3 VARCHAR(20) NOT NULL , value4 VARCHAR(20) NOT NULL , createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP , PRIMARY KEY (id)) ENGINE = InnoDB;`, async (err, rows) => {
                            if(err) return res.status(200).render("welcome", {user: false, message: err})
                            console.log('tabla de centros creada correctamente')
                            res.status(200).render("welcome", { user: false, message: 'tabla de sensoers creada correctamente' })
                        })
                      })
                    }
                })
                
            })
        }
    })
  })
};