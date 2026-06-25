require('dotenv').config();
const express = require('express');
const app = express();
const cors = require('cors')
const mongoose = require('mongoose');


const mongoURI = process.env.MONGO_URI_AUTH;
const corsService = process.env.CORS_SERVICE ? process.env.CORS_SERVICE.split(',') : [];
const corsOptions = {
  origin: corsService, 
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-token']
};
app.use(cors(corsOptions));
app.options('*', cors(corsOptions));
/// BODYPARSER
app.use(express.urlencoded({ extended: false }));
// For parsing application/json
app.use(express.json());

app.use(express.static(__dirname + "/public"));

mongoose.connect(mongoURI);

app.use('/auth', require('./routes/authRouters'));
app.use('/entidad', require('./routes/entidadRouters'));
app.use('/sede', require('./routes/sedeRouters'));
app.use('/sensors', require('./routes/sensorsRouters'));
app.use('/user', require('./routes/userRouters'));
app.use('/report', require('./routes/reportRouters'));
app.use('/telegram', require('./routes/telegramRouters'));

const PORT = process.env.PORT_AUTH || 5000;
app.listen(PORT, console.log("server is running on port:", PORT));