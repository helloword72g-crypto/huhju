const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const env = require('../config/env');
const logger = require('../config/logger');

const authRoutes = require('./routes/auth.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const ordersRoutes = require('./routes/orders.routes');
const ratesRoutes = require('./routes/rates.routes');
const adminsRoutes = require('./routes/admins.routes');
const promoRoutes = require('./routes/promo.routes');

function createServer(bot) {
  const app = express();

  // `bot` (Telegraf instance) is stashed here so route handlers can push
  // Telegram notifications when an admin changes order status via the API.
  app.locals.bot = bot;

  app.use(helmet());
  app.use(cors());
  app.use(compression());
  app.use(express.json({ limit: '1mb' }));
  app.use(morgan('combined', { stream: { write: (msg) => logger.info(msg.trim()) } }));

  app.use(
    rateLimit({
      windowMs: env.RATE_LIMIT_WINDOW_MS,
      max: env.RATE_LIMIT_MAX,
      standardHeaders: true,
      legacyHeaders: false,
    })
  );

  app.get('/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

  app.use('/api/auth', authRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/orders', ordersRoutes);
  app.use('/api/rates', ratesRoutes);
  app.use('/api/admins', adminsRoutes);
  app.use('/api/promo', promoRoutes);

  app.use((req, res) => res.status(404).json({ error: 'Not found.' }));

  // Centralized error handler — never leak stack traces to clients.
  app.use((err, req, res, next) => {
    logger.error(`[api] ${err.stack || err.message}`);
    res.status(err.status || 500).json({ error: err.publicMessage || 'Internal server error.' });
  });

  return app;
}

module.exports = createServer;
