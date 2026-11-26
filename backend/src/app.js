const express = require('express');
const { FRONTEND_DIR } = require('./config/env');
const routes = require('./routes');
const { notFound, errorHandler } = require('./middleware/errors');

const app = express();
app.use(express.json());

app.use('/api', routes);
app.use('/api', notFound);

// Frontend statik fayllar (frontend/ qovluğu)
app.use(express.static(FRONTEND_DIR));

app.use(errorHandler);

module.exports = app;
