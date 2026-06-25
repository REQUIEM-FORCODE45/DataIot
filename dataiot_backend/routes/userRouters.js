const express = require("express");
const router = express.Router();
//const isAuth = require("../middleware/auth");
const User = require("../models/userModel");
const bcrypt = require('bcrypt');

const {
  getAllUser, postRegisterUser, putChangeRol, putChangeState, putUpdateUser, putAddOrEditArea, deleteArea, putUpdateSedes, deleteUser, putTelegramId
} = require("../controllers/userControllers");
const { validateJwt } = require("../middlewares/validateJwt");

router.get("/getall", validateJwt, getAllUser);

router.post("/register", validateJwt, postRegisterUser);

router.put("/telegram", validateJwt, putTelegramId);

router.put("/update/:id_user/rol", validateJwt, putChangeRol);
    
router.put("/update/:id_user/state", validateJwt, putChangeState);

router.put("/update/:id_user", validateJwt, putUpdateUser);

router.put("/update/:id_user/area", validateJwt, putAddOrEditArea);

router.delete("/update/:id_user/area", validateJwt, deleteArea);

router.put("/update/:id_user/sedes", validateJwt, putUpdateSedes);


// *****************************************************************************************************************//
setTimeout(() => {
    console.log("Consultando usuario administrador....")
    User.findOne({ $or: [{ 'registro.email': 'admin@admin' }, { name: 'admin' }] })
        .then(async user => {
            if (user) {
                console.log('El usuario ya esta registrado.. verifique correo y usuario');
            } else {
                let name = 'admin'
                let identification = '9008377764'
                let email = 'admin@admin'
                let password = '9008377764'
                let rol = 'superAdmin'
                let entidad_id = 'na'
                let identification_type = 'NIT'

                const newUser = new User({
                    entidad_id,
                    rol,
                    registro: {
                        email,
                        password
                    },
                    profile: {
                        name,
                        identification_type,
                        identification,
                    }
                });
                bcrypt.genSalt(10, (err, salt) => {
                    bcrypt.hash(newUser.registro.password, salt, (err, hash) => {
                        if (err) throw err;
                        newUser.registro.password = hash;
                        newUser
                            .save()
                            .then(user => {
                                console.log("Su cuenta se creo con exito, " + email + " ir a iniciar sesion")
                            })
                            .catch(err => console.log(err));
                    });
                });
            }
        });
}, 1000);
// }

// *****************************************************************************************************************//
// Consulta all usuarios
router.delete("/delete/:id", validateJwt, deleteUser);

module.exports = router;