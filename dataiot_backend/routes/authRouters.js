const express = require("express");
require('dotenv').config();
const { login, renewToken, updateProfile } = require("../controllers/authConttrollers");
const router = express.Router();
const cors = require('cors');
const { validateJwt } = require("../middlewares/validateJwt");



router.post("/login", login);

router.get('/renew',  validateJwt, renewToken);

router.put('/profile', validateJwt, updateProfile);

module.exports = router;