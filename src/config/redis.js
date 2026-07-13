const Redis = require('ioredis');
const env = require('./env');
const logger = require('./logger');

const redis = new Redis(env.REDIS_URL, {
  maxRetriesPerRequest: 3,
  lazyConnect: false,
});

redis.on('error', (err) => logger.error(`[redis] ${err.message}`));
redis.on('connect', () => logger.info('[redis] connected'));

module.exports = redis;
