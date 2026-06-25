const User = require("../models/userModel");
const bcrypt = require("bcrypt");

/**
 * DESC: Consulta todos los usuarios basados en el rol de quien hace la petición
 */
exports.getAllUser = async (req, res) => {
  try {
    // 1. Identificar al usuario que hace la petición usando el req.uid del JWT
    const requester = await User.findById(req.uid);
    if (!requester) {
      return res.status(404).json({ message: "Usuario solicitante no encontrado" });
    }

    let users = [];

    // 2. Filtrar los usuarios según el rol extraído de la BD
    if (requester.rol === 'superAdmin') {
      users = await User.find({});
    } else if (requester.rol === 'entidadAdmin') {
      users = await User.find({ entidad_id: requester.entidad_id });
    } else {
      return res.status(403).json({ message: 'No tienes permiso para realizar esta solicitud' });
    }

    res.status(200).json(users);
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Error interno del servidor", detalle: err.message });
  }
};

/**
 * DESC: Registro de un nuevo usuario
 */
exports.postRegisterUser = async (req, res) => {
  const dataUser = req.body;

  try {
    const requester = await User.findById(req.uid);
    if (!requester) {
      return res.status(401).json({ message: 'No se pudo identificar al usuario solicitante' });
    }
    if (requester.rol !== 'superAdmin' && requester.rol !== 'entidadAdmin') {
      return res.status(403).json({ message: 'No tienes permiso para crear usuarios' });
    }
    if (dataUser.rol === 'superAdmin' && requester.rol !== 'superAdmin') {
      return res.status(403).json({ message: 'Solo un superAdmin puede crear usuarios con rol superAdmin' });
    }

    // 1. Verificar si el usuario ya existe (usando async/await en lugar de .then)
    const existingUser = await User.findOne({
      $or: [
        { 'profile.identification': dataUser.identification },
        { 'registro.email': dataUser.email }
      ]
    });

    if (existingUser) {
      return res.status(400).json({ 
        message: `Un usuario ya se encuentra registrado con el mismo ID o email: ${dataUser.identification} - ${dataUser.email}` 
      });
    }

    // 2. Crear la instancia del nuevo usuario
    const newUser = new User({
      entidad_id: dataUser.entidad_id,
      rol: dataUser.rol,
      registro: {
        email: dataUser.email,
        password: dataUser.identification // Contraseña por defecto
      },
      profile: {
        name: dataUser.name,
        identification_type : dataUser.identification_type,
        identification: dataUser.identification,
        phone: dataUser.phone,
        address: dataUser.address,
      },
      sedes: dataUser.sedes
    });

    // 3. Encriptar la contraseña de forma asíncrona
    const salt = await bcrypt.genSalt(10);
    newUser.registro.password = await bcrypt.hash(newUser.registro.password, salt);

    // 4. Guardar en la base de datos
    await newUser.save();
    
    // Evitamos enviar la contraseña encriptada de vuelta en la respuesta
    newUser.registro.password = undefined; 
    res.status(200).json({ message: "Usuario registrado con éxito", newUser });

  } catch (error) {
    console.log(error);
    res.status(500).json({ error: "Error interno del servidor", detalle: error.message });
  }
};

/**
 * DESC: Actualización de rol por el id del usuario 
 */
exports.putChangeRol = async (req, res) => {
  let id_user = req.params.id_user;
  let new_rol = req.body.rol;

  try {
    // 1. Validar permisos de quien hace la petición
    const requester = await User.findById(req.uid);
    if (!requester || (requester.rol !== 'superAdmin' && requester.rol !== 'entidadAdmin')) {
      return res.status(403).json({ message: 'No tienes permiso para modificar roles' });
    }

    if (new_rol === 'superAdmin' && requester.rol !== 'superAdmin') {
      return res.status(403).json({ message: 'Solo un superAdmin puede asignar el rol superAdmin' });
    }

    // 2. Buscar y actualizar al usuario destino
    let targetUser = await User.findById(id_user);
    if (!targetUser) {
      return res.status(404).json({ message: 'Usuario a modificar no encontrado' });
    }

    targetUser.rol = new_rol;
    await targetUser.save();
    
    res.status(200).json({ message: 'Se actualizó con éxito el rol del usuario', rol: new_rol });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Error interno del servidor", detalle: err.message });
  }
};

/**
 * DESC: Actualización de estado por el id del usuario 
 */
exports.putChangeState = async (req, res) => {
  let id_user = req.params.id_user;
  let new_state = req.body.state;

  try {
    // 1. Validar permisos de quien hace la petición
    const requester = await User.findById(req.uid);
    if (!requester || (requester.rol !== 'superAdmin' && requester.rol !== 'entidadAdmin')) {
      return res.status(403).json({ message: 'No tienes permiso para modificar estados' });
    }

    // 2. Buscar y actualizar al usuario destino
    let targetUser = await User.findById(id_user);
    if (!targetUser) {
      return res.status(404).json({ message: 'Usuario a modificar no encontrado' });
    }

    targetUser.state = new_state;
    await targetUser.save();
    
    res.status(200).json({ message: 'El estado del usuario ha sido actualizado', state: new_state });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Error interno del servidor", detalle: err.message });
  }
};

/**
 * DESC: Actualización de datos del usuario
 */
exports.putUpdateUser = async (req, res) => {
  const id_user = req.params.id_user;
  const dataUpdate = req.body;

  try {
    const requester = await User.findById(req.uid);
    if (!requester) {
      return res.status(404).json({ message: "Usuario solicitante no encontrado" });
    }

    const targetUser = await User.findById(id_user);
    if (!targetUser) {
      return res.status(404).json({ message: 'Usuario a modificar no encontrado' });
    }

    const isSelf = requester._id.toString() === id_user;
    const isAdmin = requester.rol === 'superAdmin' || requester.rol === 'entidadAdmin';

    if (!isSelf && !isAdmin) {
      return res.status(403).json({ message: 'No tienes permiso para modificar este usuario' });
    }

    if (dataUpdate.entidad_id !== undefined) targetUser.entidad_id = dataUpdate.entidad_id;
    if (dataUpdate.state !== undefined) targetUser.state = dataUpdate.state;
    if (dataUpdate.rol !== undefined && isAdmin) {
      if (dataUpdate.rol === 'superAdmin' && requester.rol !== 'superAdmin') {
        return res.status(403).json({ message: 'Solo un superAdmin puede asignar el rol superAdmin' });
      }
      targetUser.rol = dataUpdate.rol;
    }

    if (dataUpdate.profile) {
      if (dataUpdate.profile.name !== undefined) targetUser.profile.name = dataUpdate.profile.name;
      if (dataUpdate.profile.identification_type !== undefined) targetUser.profile.identification_type = dataUpdate.profile.identification_type;
      if (dataUpdate.profile.identification !== undefined) targetUser.profile.identification = dataUpdate.profile.identification;
      if (dataUpdate.profile.phone !== undefined) targetUser.profile.phone = dataUpdate.profile.phone;
      if (dataUpdate.profile.address !== undefined) targetUser.profile.address = dataUpdate.profile.address;
    }

    if (dataUpdate.permisos && isAdmin) {
      if (dataUpdate.permisos.view !== undefined) targetUser.permisos.view = dataUpdate.permisos.view;
      if (dataUpdate.permisos.write !== undefined) targetUser.permisos.write = dataUpdate.permisos.write;
      if (dataUpdate.permisos.edit !== undefined) targetUser.permisos.edit = dataUpdate.permisos.edit;
      if (dataUpdate.permisos.delete !== undefined) targetUser.permisos.delete = dataUpdate.permisos.delete;
    }

    if (dataUpdate.sedes !== undefined && isAdmin) {
      targetUser.sedes = dataUpdate.sedes;
    }

    if (dataUpdate.password) {
      const salt = await bcrypt.genSalt(10);
      targetUser.registro.password = await bcrypt.hash(dataUpdate.password, salt);
    }

    await targetUser.save();
    targetUser.registro.password = undefined;

    res.status(200).json({ message: 'Usuario actualizado con éxito', user: targetUser });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Error interno del servidor", detalle: err.message });
  }
};

/**
 * DESC: Agregar o editar un área a una sede del usuario
 */
exports.putAddOrEditArea = async (req, res) => {
  const id_user = req.params.id_user;
  const { id_sede, id_area, name } = req.body;

  try {
    const requester = await User.findById(req.uid);
    if (!requester || (requester.rol !== 'superAdmin' && requester.rol !== 'entidadAdmin')) {
      return res.status(403).json({ message: 'No tienes permiso para modificar áreas' });
    }

    const targetUser = await User.findById(id_user);
    if (!targetUser) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }

    const sede = targetUser.sedes.find(s => s.id_sede.toString() === id_sede);
    if (!sede) {
      return res.status(404).json({ message: 'Sede no encontrada' });
    }

    if (id_area) {
      const areaIndex = sede.areas.findIndex(a => a.id_area.toString() === id_area);
      if (areaIndex !== -1) {
        sede.areas[areaIndex].name = name;
      } else {
        sede.areas.push({ name, id_area });
      }
    } else {
      const newId = new require('mongoose').Types.ObjectId();
      sede.areas.push({ name, id_area: newId });
    }

    await targetUser.save();
    res.status(200).json({ message: 'Área agregada/actualizada con éxito', sede });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Error interno del servidor", detalle: err.message });
  }
};

/**
 * DESC: Eliminar un área de una sede del usuario
 */
exports.deleteArea = async (req, res) => {
  const id_user = req.params.id_user;
  const { id_sede, id_area } = req.body;

  try {
    const requester = await User.findById(req.uid);
    if (!requester || (requester.rol !== 'superAdmin' && requester.rol !== 'entidadAdmin')) {
      return res.status(403).json({ message: 'No tienes permiso para eliminar áreas' });
    }

    const targetUser = await User.findById(id_user);
    if (!targetUser) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }

    const sede = targetUser.sedes.find(s => s.id_sede.toString() === id_sede);
    if (!sede) {
      return res.status(404).json({ message: 'Sede no encontrada' });
    }

    const areaIndex = sede.areas.findIndex(a => a.id_area.toString() === id_area);
    if (areaIndex === -1) {
      return res.status(404).json({ message: 'Área no encontrada' });
    }

    sede.areas.splice(areaIndex, 1);
    await targetUser.save();

    res.status(200).json({ message: 'Área eliminada con éxito', sede });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Error interno del servidor", detalle: err.message });
  }
};

/**
 * DESC: Actualizar las sedes completas del usuario
 */
exports.putUpdateSedes = async (req, res) => {
  const id_user = req.params.id_user;
  const { sedes } = req.body;

  try {
    const requester = await User.findById(req.uid);
    if (!requester || (requester.rol !== 'superAdmin' && requester.rol !== 'entidadAdmin')) {
      return res.status(403).json({ message: 'No tienes permiso para modificar sedes' });
    }

    const targetUser = await User.findById(id_user);
    if (!targetUser) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }

    targetUser.sedes = sedes;
    await targetUser.save();

    res.status(200).json({ message: 'Sedes actualizadas con éxito', sedes: targetUser.sedes });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Error interno del servidor", detalle: err.message });
  }
};

exports.putTelegramId = async (req, res) => {
  const { chat_id } = req.body;

  if (!chat_id) {
    return res.status(400).json({ message: 'El campo chat_id es requerido' });
  }

  try {
    const user = await User.findById(req.uid);
    if (!user) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }

    user.telegramChatId = chat_id;
    await user.save();

    res.status(200).json({ message: 'Telegram Chat ID vinculado con exito', telegramChatId: chat_id });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Error interno del servidor", detalle: err.message });
  }
};

exports.deleteUser = async (req, res) => {
  const { id } = req.params;
  
  try {
    const requester = await User.findById(req.uid);
    if (!requester || (requester.rol !== 'superAdmin' && requester.rol !== 'entidadAdmin')) {
      return res.status(403).json({ message: 'No tienes permiso para eliminar usuarios' });
    }
    
    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }
    
    await User.findByIdAndDelete(id);
    
    res.status(200).json({ 
      message: 'Usuario eliminado correctamente',
      deletedId: id
    });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Error interno del servidor", detalle: err.message });
  }
};