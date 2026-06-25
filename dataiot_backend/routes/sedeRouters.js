const express = require("express");
const { getPage } = require("../controllers/sedeControllers");
const { validateJwt } = require("../middlewares/validateJwt");
const router = express.Router();

// HOME PAGE
router.get("/page/:id_entidad/get", validateJwt, getPage);


module.exports = router;