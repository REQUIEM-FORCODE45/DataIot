const bcrypt = require("bcrypt");
const User = require("../models/userModel");
const { generateToken } = require("../helpers/JWT.js");


exports.login = async (req, res) => {
  const { email, password } = req.body;

  try {
    // 1. Buscar al usuario por el email (dentro del objeto registro)
    const user = await User.findOne({ "registro.email": email });

    // 2. Si no existe, error
    if (!user) {
      return res.status(401).json({
        ok: false,
        message: "Usuario o contraseña incorrectos"
      });
    }

    // 3. Comparar la contraseña enviada con el hash de la DB
    const isMatch = await bcrypt.compare(password, user.registro.password);

    if (!isMatch) {
      return res.status(401).json({
        ok: false,
        message: "Usuario o contraseña incorrectos"
      });
    }

    // 4. (Opcional) Aquí es donde más adelante generarás el Token
    // const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);
    const token = await generateToken(user._id, user.registro.email);

    // 5. Respuesta exitosa
    return res.json({
      ok: true,
      user: {
        rol: user.rol,
        entidad_id: user.entidad_id,
        email: user.registro.email,
        sedes: user.sedes,
        name: user.profile.name
      },
      token
    });

  } catch (error) {
    console.error("Error en login manual:", error);
    return res.status(500).json({
      ok: false,
      message: "Error interno del servidor"
    });
  }
}

exports.renewToken = async(req, res = express.response ) =>{

    const uid = req.uid;
    const name = req.name;
    const user_send = await User.findOne({ _id: uid });
    token = await generateToken(uid, name);

    return res.json({
      ok: true,
      user: {
        rol: user_send.rol,
        entidad_id: user_send.entidad_id,
        email: user_send.registro.email,
        sedes:user_send.sedes,
        name:user_send.profile.name
      },
      token
    });

}

exports.updateProfile = async (req, res) => {
  const uid = req.uid;
  const { name, password } = req.body;
  
  try {
    const user = await User.findById(uid);
    if (!user) {
      return res.status(404).json({ ok: false, message: "Usuario no encontrado" });
    }
    
    if (name) {
      if (!user.profile) user.profile = {};
      user.profile.name = name;
    }
    
    if (password) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);
      if (!user.registro) user.registro = {};
      user.registro.password = hashedPassword;
    }
    
    await user.save();
    
    return res.json({
      ok: true,
      message: "Perfil actualizado correctamente",
      user: {
        name: user.profile?.name,
        email: user.registro?.email
      }
    });
    
  } catch (error) {
    console.error("Error al actualizar perfil:", error);
    return res.status(500).json({ ok: false, message: "Error interno del servidor" });
  }
};

