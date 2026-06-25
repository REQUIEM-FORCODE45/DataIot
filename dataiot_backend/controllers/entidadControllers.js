const Entidad = require("../models/entidadModel");
const Sensor = require("../models/sensorsModel");

exports.register_entidad = async (req, res) => {
    console.log('post new entidad')
    console.log(req.body)
    
    try {
        const new_entidad = new Entidad(req.body);

        let result = await new_entidad.save();
        res.status(200).json({message:"Se agrego con exito la nueva entidad", result});
    } catch (error) {
        console.log(error)
        res.status(500).json(error);
    }
};

exports.update_icon = async (req, res) => {
    console.log('update icon entidad')
    // console.log(req.body)
    let id_entidad = req.params.id_entidad
    try {
        let entidad = await Entidad.findById(id_entidad);
        if(!entidad) return res.status(404).json({ message: "No se encontro entidad" });
        entidad.icon_name = req.file.filename;
        const update = await entidad.save()
        if(!update) return res.status(500).json({ message: "Error al actualizar la entidad" });
        res.status(200).json({message: 'Se actualizo correctamente la sede', update});
    } catch (err) {
        console.log(err)
        res.status(500).json(err);
    }
};

exports.get_all_entidades = async (req, res) => {
    try {
      let entidades = await Entidad.find({});
      res.status(200).json(entidades);
    } catch (err) {
      res.status(500).json(err);
    }
};

exports.get_entidad = async (req, res) => {
    let id_entidad = req.params.id_entidad
    try {
        let entidad = await Entidad.findById(id_entidad).select('name nit verif phone email icon_name');
        if(!entidad) return res.status(404).json({ message: "No se encontro entidad" });
        res.status(200).json(entidad);
    } catch (err) {
      res.status(500).json(err);
    }
};

exports.get_sede = async (req, res) => {
    let id_entidad = req.params.id_entidad
    try {
        let entidad = await Entidad.findById(id_entidad);
        if(!entidad) return res.status(404).json({ message: "No se encontro entidad" });
        let sede = entidad.sedes
        res.status(200).json(sede);
    } catch (err) {
      res.status(500).json(err);
    }
};

exports.update_sede = async (req, res) => {
    let id_entidad = req.params.id_entidad
    console.log(req.body)
    try {
        let entidad = await Entidad.findById(id_entidad);
        if(!entidad) return res.status(404).json({ message: "No se encontro entidad" });
        const sede = new Entidad.sedes({
            name: req.body.name,
            department: req.body.department,
            department_code: req.body.department_code,
            city: req.body.city,
            city_code: req.body.city_code,
            address: req.body.address
        });
        entidad.sedes.push(sede)
        let update = await entidad.save()
        res.status(200).json({message: 'Se actualizo correctamente la sede', update});
    } catch (err) {
        console.log(err)
        res.status(500).json(err);
    }
};

exports.add_area = async (req, res) => {
    let id_entidad = req.params.id_entidad
    let id_sede = req.params.id_sede
    console.log(req.body)
    try {
        let entidad = await Entidad.findById(id_entidad);
        if(!entidad) return res.status(404).json({ message: "No se encontro entidad" });
        let sede = entidad.sedes.id(id_sede)
        if(!sede) return res.status(404).json({ message: "No se encontro sede" });
        const area = new Entidad.sedes.areas({
            name: req.body.name
        });
        sede.areas.push(area)
        let update = await entidad.save()
        res.status(200).json({message: 'Se agrego correctamente el area', update});
    } catch (err) {
        console.log(err)
        res.status(500).json(err);
    }
};

exports.add_host = async (req, res) => {
    let id_entidad = req.params.id_entidad
    let id_sede = req.params.id_sede
    console.log(req.body)
    try {
        let entidad = await Entidad.findById(id_entidad);
        if(!entidad) return res.status(404).json({ message: "No se encontro entidad" });
        let sede = entidad.sedes.id(id_sede)
        if(!sede) return res.status(404).json({ message: "No se encontro sede" });
        // const area = new Entidad.sedes.areas({
        //     name: req.body.name
        // });
        sede.host.push(req.body.host)
        let update = await entidad.save()
        res.status(200).json({message: 'Se agrego correctamente el host', update});
    } catch (err) {
        console.log(err)
        res.status(500).json(err);
    }
};

exports.add_modulo = async (req, res) => {
    let id_entidad = req.params.id_entidad
    let id_sede = req.params.id_sede
    let id_area = req.params.id_area
    console.log(req.body)
    try {
        let entidad = await Entidad.findById(id_entidad);
        if(!entidad) return res.status(404).json({ message: "No se encontro entidad" });
        let sede = entidad.sedes.id(id_sede)
        if(!sede) return res.status(404).json({ message: "No se encontro sede" });
        let area = sede.areas.id(id_area)
        if(!area) return res.status(404).json({ message: "No se encontro area" });
        const modulo = new Entidad.sedes.areas.modulos(req.body);
        area.modulos.push(modulo)
        let update = await entidad.save()
        if(!update) return res.status(500).json({ message: "Error al actualizar la entidad" });

        // Update sensors with new modulo_id
        const sensor = new Sensor({
            entidad_id: id_entidad,
            entidad_name: entidad.name,
            sede_id: id_sede,
            sede_name: sede.name,
            area_id: id_area,
            area_name: area.name,
            ubicacion: req.body.ubicacion,
            host: req.body.host,
            tipo: req.body.type_modulo,
            module: req.body.modulo,
            modulo_id:  req.body.id_modulo,
            calibration: {
                value: 0,
            }
        });
        await sensor.save();

        res.status(200).json({message: 'Se agrego correctamente el nuevo modulo', update});
    } catch (err) {
        console.log(err)
        res.status(500).json(err);
    }
};

exports.updateSedeName = async (req, res) => {
    const { id_entidad, id_sede } = req.params;
    const { name } = req.body;

    try {
        if (!name) return res.status(400).json({ message: "El campo name es requerido" });

        const entidad = await Entidad.findById(id_entidad);
        if (!entidad) return res.status(404).json({ message: "Entidad no encontrada" });

        const sede = entidad.sedes.id(id_sede);
        if (!sede) return res.status(404).json({ message: "Sede no encontrada" });

        const oldName = sede.name;
        sede.name = name;
        await entidad.save();

        await Sensor.updateMany(
            { sede_id: id_sede },
            { sede_name: name }
        );

        res.status(200).json({ message: "Nombre de sede actualizado", oldName, newName: name });
    } catch (error) {
        console.error("Error al actualizar nombre de sede:", error);
        res.status(500).json({ message: "Error interno del servidor" });
    }
};

exports.updateAreaName = async (req, res) => {
    const { id_entidad, id_sede, id_area } = req.params;
    const { name } = req.body;

    try {
        if (!name) return res.status(400).json({ message: "El campo name es requerido" });

        const entidad = await Entidad.findById(id_entidad);
        if (!entidad) return res.status(404).json({ message: "Entidad no encontrada" });

        const sede = entidad.sedes.id(id_sede);
        if (!sede) return res.status(404).json({ message: "Sede no encontrada" });

        const area = sede.areas.id(id_area);
        if (!area) return res.status(404).json({ message: "Área no encontrada" });

        const oldName = area.name;
        area.name = name;
        await entidad.save();

        await Sensor.updateMany(
            { area_id: id_area },
            { area_name: name }
        );

        res.status(200).json({ message: "Nombre de área actualizado", oldName, newName: name });
    } catch (error) {
        console.error("Error al actualizar nombre de área:", error);
        res.status(500).json({ message: "Error interno del servidor" });
    }
};

exports.deleteEntidad = async (req, res) => {
    const { id } = req.params;
    
    try {
        const entidad = await Entidad.findById(id);
        if (!entidad) {
            return res.status(404).json({ message: "Entidad no encontrada" });
        }
        
        await Entidad.findByIdAndDelete(id);
        
        res.status(200).json({ 
            message: "Entidad eliminada correctamente",
            deletedId: id
        });
    } catch (error) {
        console.error("Error al eliminar entidad:", error);
        res.status(500).json({ message: "Error interno del servidor" });
    }
};

exports.updateEntidad = async (req, res) => {
    const { id } = req.params;
    
    try {
        const entidad = await Entidad.findById(id);
        if (!entidad) {
            return res.status(404).json({ message: "Entidad no encontrada" });
        }
        
        const updateData = req.body;
        
        // Actualizar campos principales
        if (updateData.name) entidad.name = updateData.name;
        if (updateData.nit) entidad.nit = updateData.nit;
        if (updateData.verif) entidad.verif = updateData.verif;
        if (updateData.phone) entidad.phone = updateData.phone;
        if (updateData.email) entidad.email = updateData.email;
        if (updateData.icon_name) entidad.icon_name = updateData.icon_name;
        
        // Actualizar sedes si se envían
        if (updateData.sedes) {
            entidad.sedes = updateData.sedes;
        }
        
        const result = await entidad.save();
        
        res.status(200).json({ 
            message: "Entidad actualizada correctamente",
            result 
        });
    } catch (error) {
        console.error("Error al actualizar entidad:", error);
        res.status(500).json({ message: "Error interno del servidor" });
    }
};
