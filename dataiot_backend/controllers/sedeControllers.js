const Entidad = require("../models/entidadModel");
const User = require("../models/userModel"); // Asegúrate de importar tu modelo de Usuario aquí
const { url_data } = require('../utils/config_auth');

exports.getPage = async (req, res) => {
    try {
        // 1. Buscamos al usuario en la base de datos usando el req.uid que inyectó el middleware
        const user = await User.findById(req.uid);
        
        if (!user) {
            return res.status(404).json({ error: "Usuario no encontrado en la base de datos" });
        }

        const page = 'inicio';
        let entidad = await Entidad.findById(req.params.id_entidad);
        
        if(!entidad) {
            return res.status(404).json({ error: "No se encontró la entidad" });
        }

        // 2. Validación de seguridad (pasando ambos IDs a String para evitar errores de tipo ObjectId)
        const isAuthorized = (user.entidad_id && entidad._id.toString() === user.entidad_id.toString()) || user.rol === 'superAdmin';

        if(!isAuthorized) {
            return res.status(403).json({ error: "No tienes permiso para ingresar a esta entidad" });
        }

        // 3. Construcción de la respuesta
        let infoEntidad = {
            name: entidad.name,
            nit: entidad.nit,
            verif: entidad.verif,
            phone: entidad.phone,
            email: entidad.email,
            icon: entidad.icon_name,
            sedes: []
        };
        
        let sedeSelect = null;

        // 4. Lógica de roles (ahora evaluando user.rol extraído de la BD)
        if(user.rol === 'entidadAdmin' || user.rol === 'superAdmin'){
            sedeSelect = entidad.sedes[0];
            infoEntidad.sedes = entidad.sedes;
            if(!sedeSelect) return res.status(404).json({ error: "La entidad no tiene sedes registradas aún" });
        } 
        else if(user.rol === 'sedeAdmin'){
            if(!user.sedes || user.sedes.length === 0) {
                return res.status(403).json({ error: "El usuario no tiene sedes asignadas" });
            }
            sedeSelect = entidad.sedes.id(user.sedes[0].id_sede);
            if(!sedeSelect) return res.status(404).json({ error: "Su sede ya no está disponible" });
        } 
        else if(user.rol === 'user'){
            if(entidad.sedes.length !== 0 && user.sedes){
                entidad.sedes.forEach(sede => {
                    const sedeIndex = user.sedes.findIndex(s => s.id_sede === sede._id.toString());
                    if(sedeIndex !== -1){
                        let sedeFound = {
                            name: sede.name,
                            department: sede.department,
                            city: sede.city,
                            address: sede.address,
                            areas: []
                        };
                        if(sede.areas.length !== 0){
                            sede.areas.forEach(area => {
                                if(user.sedes[sedeIndex].areas.find(a => a.id_area === area._id.toString())){
                                    sedeFound.areas.push(area);
                                }
                            });
                        }
                        infoEntidad.sedes.push(sedeFound);
                    }
                });
                sedeSelect = infoEntidad.sedes[0] || null;
            }
        } else {
            return res.status(401).json({ error: 'Rol no reconocido o acceso denegado' });
        }

        // 5. Devolvemos el JSON
        res.status(200).json({ 
            user: {
                uid: user._id,
                name: user.name,
                rol: user.rol,
                entidad_id: user.entidad_id
            }, 
            infoEntidad, 
            sedeSelect, 
            page, 
            url_data 
        });

    } catch (error) {
        console.log(error);
        res.status(500).json({ error: "Error interno del servidor", detalle: error.message });
    }
};