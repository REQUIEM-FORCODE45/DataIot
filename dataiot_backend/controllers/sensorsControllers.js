const Sensor = require("../models/sensorsModel");
const Entidad = require("../models/entidadModel");
const path = require("path");
const fs = require("fs");

exports.getSensors = async (req, res) => {
    try {
        const Sensors = await Sensor.find();
        res.status(200).json(Sensors);
    } catch (err) {
      res.status(500).json(err);
    }
};

exports.checkModuloId = async (req, res) => {
    try {
        const exists = await Sensor.exists({ modulo_id: req.params.modulo_id });
        res.status(200).json(!!exists);
    } catch (err) {
      res.status(500).json(err);
    }
};

exports.deleteSensorById = async (req, res) => {
    try {
        const sensor = await Sensor.findOneAndDelete({ modulo_id: req.params.modulo_id });
        res.status(200).json({ deleted: !!sensor, sensor });
    } catch (err) {
      res.status(500).json(err);
    }
};

exports.updateSensor = async (req, res) => {
    console.log('Actualizacion de modulo -- req.body')
    console.log(req.body)
    try {
        const sensor = await Sensor.find({modulo_id: req.body.id_modulo});
        res.status(200).json(sensor);
    } catch (err) {
        console.log(err)
        res.status(500).json(err);
    }
};

exports.deleteSensor = async (req, res) => {
    try {
        const { entidadId, sedeId, areaId, moduloId } = req.params;
        const sensor = await Sensor.findOneAndDelete({
            entidad_id: entidadId,
            sede_id: sedeId,
            area_id: areaId,
            modulo_id: moduloId
        });
        if (!sensor) {
            return res.status(404).json({ message: 'Sensor no encontrado' });
        }
        res.status(200).json({ message: 'Sensor eliminado correctamente', sensor });
    } catch (err) {
        console.log(err);
        res.status(500).json(err);
    }
};

exports.updateData = async (req, res) => {
    console.log('Actualizacion de datos equipo modulo -- req.body')
    console.log(req.body)
    console.log('req.params')
    console.log(req.params)
    try {
        const sensor = await Sensor.findOne({
            modulo_id: req.params.moduloId,
            area_id: req.params.areaId
        });
        console.log('sensor found:')
        console.log(sensor)
        if(!sensor) return res.status(404).json({message: 'Sensor not found'});
        sensor.hv.nombre = req.body.nombre;
        sensor.hv.marca = req.body.marca;
        sensor.hv.modelo = req.body.modelo;
        sensor.hv.serial = req.body.serie;
        sensor.hv.area = req.body.area;
        sensor.hv.instalacion = req.body.fechaInstalacion;
        sensor.hv.responsable = req.body.responsable;
        sensor.hv.verificacion = req.body.fechaVerificacion;
        await sensor.save();

        res.status(200).json({sensor, message: 'Sensor data updated successfully'});
    } catch (err) {
        console.log(err)
        res.status(500).json(err);
    }
};

exports.updateSensorModule = async (req, res) => {
    const { moduloId } = req.params;
    
    try {
        const sensor = await Sensor.findOne({ modulo_id: moduloId });
        if (!sensor) {
            return res.status(404).json({ message: 'Sensor no encontrado' });
        }
        
        const updateData = req.body;
        
        // Actualizar campos principales (excluye hv)
        if (updateData.entidad_id) sensor.entidad_id = updateData.entidad_id;
        if (updateData.entidad_name) sensor.entidad_name = updateData.entidad_name;
        if (updateData.sede_id) sensor.sede_id = updateData.sede_id;
        if (updateData.sede_name) sensor.sede_name = updateData.sede_name;
        if (updateData.area_id) sensor.area_id = updateData.area_id;
        if (updateData.area_name) sensor.area_name = updateData.area_name;
        if (updateData.ubicacion) sensor.ubicacion = updateData.ubicacion;
        if (updateData.host) sensor.host = updateData.host;
        if (updateData.module) sensor.module = updateData.module;
        if (updateData.tipo) sensor.tipo = updateData.tipo;
        
        // Actualizar mantenimientos si se envían
        if (updateData.mantenimientos) {
            sensor.mantenimientos = updateData.mantenimientos;
        }
        
        // Actualizar calibración si se envía
        if (updateData.calibration) {
            sensor.calibration = updateData.calibration;
        }
        
        const result = await sensor.save();
        
        // Actualizar también en la colección de Entidad (sedes -> areas -> modulos)
        const updateFields = {};
        if (updateData.host) updateFields['sedes.$[].areas.$[].modulos.$[mod].host'] = updateData.host;
        if (updateData.module) updateFields['sedes.$[].areas.$[].modulos.$[mod].modulo'] = updateData.module;
        if (updateData.ubicacion) updateFields['sedes.$[].areas.$[].modulos.$[mod].ubicacion'] = updateData.ubicacion;
        
        if (Object.keys(updateFields).length > 0) {
            await Entidad.updateOne(
                { 'sedes.areas.modulos.id_modulo': moduloId },
                { $set: updateFields },
                { arrayFilters: [{ 'mod.id_modulo': moduloId }] }
            );
        }
        
        res.status(200).json({ 
            message: 'Sensor actualizado correctamente',
            sensor: result 
        });
    } catch (err) {
        console.log(err)
        res.status(500).json(err);
    }
};

exports.getData = async (req, res) => {
    console.log(req.body)
    console.log('req.params')
    console.log(req.params)
    try {
        const sensor = await Sensor.findOne({
            modulo_id: req.params.moduloId,
            area_id: req.params.areaId
        });
        if(!sensor) return res.status(404).json({message: 'Sensor not found'});

        console.log('sensor found:')
        console.log(sensor)

        res.status(200).json({sensor, message: 'Sensor data Fou successfully'});
    } catch (err) {
        console.log(err)
        res.status(500).json(err);
    }
};

exports.postImage = async (req, res) => {
    console.log(req.body)
    console.log('req.params')
    console.log(req.params)
    try {
        const sensor = await Sensor.findOne({
            modulo_id: req.params.moduloId,
            area_id: req.params.areaId
        });
        if(!sensor) return res.status(404).json({message: 'Sensor not found'});

        console.log('sensor found:')
        console.log(sensor)

        sensor.hv.image =  req.file.filename;
        
        const update = await sensor.save();
        if(!update) return res.status(500).json({ message: "Error al guardar imagen" });

        res.status(200).json({update, message: 'Imagen guardada correctamente'});
    } catch (err) {
        console.log(err)
        res.status(500).json(err);
    }
};

exports.updateMantenimiento = async (req, res) => {
    console.log('Actualizacion de mantenimiento -- req.body')
    console.log(req.body)
    console.log('req.params')
    console.log(req.params)
    try {
        const sensor = await Sensor.findOne({
            modulo_id: req.params.moduloId,
            area_id: req.params.areaId
        });
        console.log('sensor found:')
        console.log(sensor)
        if(!sensor) return res.status(404).json({message: 'Sensor not found'});
        const mantenimientoRecord = {
            fecha: req.body.fechaMantenimiento,
            frecuencia: req.body.frecuenciaMantenimiento,
            observaciones: req.body.observacionesMantenimiento
        };
        sensor.mantenimientos.push(mantenimientoRecord);
        
        const update = await sensor.save();
        if(!update) return res.status(500).json({ message: "Error al guardar imagen" });
        res.status(200).json({update, message: 'Mantenimiento agregado correctamente'});
    } catch (err) {
        console.log(err)
        res.status(500).json(err);
    }
};

exports.getImage = async (req, res) => {
    const { filename } = req.params;
    const imagePath = path.join(__dirname, "../public/uploads/sensors", filename);

    if (!fs.existsSync(imagePath)) {
        return res.status(404).json({ message: "Imagen no encontrada" });
    }

res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type', 'x-token');
    
    res.sendFile(imagePath);
};

exports.deleteSensorModule = async (req, res) => {
    const { moduloId } = req.params;
    
    try {
        const sensor = await Sensor.findOneAndDelete({ modulo_id: moduloId });
        if (!sensor) {
            return res.status(404).json({ message: 'Sensor no encontrado en colección sensors' });
        }
        
        await Entidad.updateOne(
            { 'sedes.areas.modulos.id_modulo': moduloId },
            { $pull: { 'sedes.$[].areas.$[].modulos': { id_modulo: moduloId } } }
        );
        
        res.status(200).json({ 
            message: 'Sensor eliminado correctamente',
            sensor 
        });
    } catch (err) {
        console.log(err);
        res.status(500).json(err);
    }
};
