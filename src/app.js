const express = require('express');
const mongoSanitize = require('express-mongo-sanitize');
const cors = require('cors');
const config = require('./config/config');
const routes = require('./routes/v1');
const { errorConverter, errorHandler } = require('./middlewares/error');
const ApiError = require('./utils/ApiError');

const app = express();

app.use(cors())

app.use(express.json());

app.use(express.urlencoded({ extended: true }));

app.use((req, res, next) => {
  Object.defineProperty(req, 'query', {
    value: { ...req.query },
    writable: true,
    configurable: true,
    enumerable: true,
  });
  Object.defineProperty(req, 'params', {
    value: { ...req.params },
    writable: true,
    configurable: true,
    enumerable: true,
  });
  next();
});

app.use(mongoSanitize());


app.use('/v1', routes);

app.use((req, res, next) => {
  next(new ApiError(404, 'Not found'));
});

app.use(errorConverter);
app.use(errorHandler);

module.exports = app;
