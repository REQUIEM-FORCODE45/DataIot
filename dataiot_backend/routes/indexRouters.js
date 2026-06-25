const express = require("express");
const { getHomePage } = require("../controllers/indexControllers");
const router = express.Router();

// HOME PAGE
router.get("/", getHomePage);


module.exports = router;
