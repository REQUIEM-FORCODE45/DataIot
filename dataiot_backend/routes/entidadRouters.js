const express = require("express");
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const { 
    register_entidad, get_all_entidades, get_entidad, get_sede, update_sede, add_area, add_host, add_modulo, update_icon, deleteEntidad, updateEntidad, updateSedeName, updateAreaName
} = require("../controllers/entidadControllers");


// Configuración de Multer 
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadDir = './public/uploads/icons';
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        // Usar timestamp para hacer único el nombre
        const timestamp = Date.now();
        const fileExtension = path.extname(file.originalname); 
        const fileName = 'icon-' + timestamp + fileExtension;
        cb(null, fileName.toLowerCase());
    }
});

const upload = multer({ 
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB límite
    },
    fileFilter: (req, file, cb) => {
        // Validar que sea una imagen
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Solo se permiten archivos de imagen'), false);
        }
    }
});

  
/**
 * type:GET
 * DESC: REGISTRO NUEVA ENTIDAD
 */
router.post("/register",  upload.fields([{ name: 'icon', maxCount: 1 }]), register_entidad);

router.post("/api/update/:id_entidad/icon", upload.single('image'), update_icon);

/**
 * type:GET
 * DESC: Consulta todas las entidades registradas
 */
router.get("/getall", get_all_entidades);

/**
 * type:GET
 * DESC: Consulta info de una entidad por ID
 */
router.get("/get/:id_entidad", get_entidad);

/**
 * type:GET
 * DESC: Consulta todas las sede de la entidad registradas
 */
router.get("/get/:id_entidad/sede", get_sede);

/**
 * type: POST
 * DESC: agregar las sede de la entidad
 */
router.post("/add/:id_entidad/sede", update_sede);

/**
 * type: POST
 * DESC: agregar las sede de la entidad
 */
router.post("/add/:id_entidad/:id_sede/area", add_area);

/**
 * type: POST
 * DESC: agregar las host a la sede
 */
router.post("/add/:id_entidad/:id_sede/host", add_host);

/**
 * type: POST
 * DESC: agregar un nuevo modulo al area
 */
router.post("/add/:id_entidad/:id_sede/:id_area/modulo", add_modulo);

/**
 * type: DELETE
 * DESC: Eliminar una entidad por ID
 */
router.delete("/delete/:id", deleteEntidad);

/**
 * type: PUT
 * DESC: Actualizar una entidad y todo su contenido
 */
router.put("/update/:id", updateEntidad);

/**
 * type: PUT
 * DESC: Actualizar el nombre de una sede
 */
router.put("/update/:id_entidad/sede/:id_sede", updateSedeName);

/**
 * type: PUT
 * DESC: Actualizar el nombre de un area
 */
router.put("/update/:id_entidad/sede/:id_sede/area/:id_area", updateAreaName);

module.exports = router;