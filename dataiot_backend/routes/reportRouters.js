const express = require('express');
const router = express.Router();
const { generateReport } = require('../controllers/reportControllers');
const { validateJwt } = require('../middlewares/validateJwt');

router.post('/generate', validateJwt, generateReport);

module.exports = router;
