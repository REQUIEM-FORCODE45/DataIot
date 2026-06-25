const express = require("express");
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const { getSensors, updateSensor, deleteSensor, deleteSensorById, updateData, getData, postImage, updateMantenimiento, checkModuloId, getImage, updateSensorModule, deleteSensorModule } = require("../controllers/sensorsControllers");
const { validateJwt } = require("../middlewares/validateJwt");

// Configuración de Multer 
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadDir = './public/uploads/sensors';
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        // Usar timestamp para hacer único el nombre
        const timestamp = Date.now();
        const fileExtension = path.extname(file.originalname); 
        const fileName = 'image-' + timestamp + fileExtension;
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

// get all sensors registers
router.get("/", getSensors); // funciona

// Check if modulo_id exists
router.get("/check/:modulo_id", checkModuloId);

// Delete sensor by modulo_id
router.delete("/:modulo_id", deleteSensorById);

// Update module 
//router.put("/", updateSensor); //revisar 

// Update module (complete)
router.put("/update/:moduloId", updateSensorModule);

// Delete module (nueva ruta)
router.delete("/update/:moduloId", deleteSensorModule);

// Update module 
router.delete("/delete/:entidadId/:sedeId/:areaId/:moduloId/modulo",  deleteSensor); //revisar 

// Post module 
router.post("/api/updateData/:areaId/:moduloId/modulo", updateData); //funciona

router.get("/api/getData/:areaId/:moduloId/modulo", getData); // funciona

router.post("/api/upload/:areaId/:moduloId/image", upload.single('image'), postImage); // funciona

router.post("/api/mantenimiento/:areaId/:moduloId/modulo", updateMantenimiento); // funciona

router.get("/api/image/:filename", getImage);
router.options("/api/image/:filename", (req, res) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type, x-token');
    res.sendStatus(200);
});

module.exports = router;