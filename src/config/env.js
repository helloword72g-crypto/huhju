require('dotenv').config();

function required(name, fallback) {
  const val = process.env[name] ?? fallback;
  if (val === undefined) {
    throw new Error(`[config] Missing required env var: ${name}`);
  }
  return val;
}

const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  LOG_LEVEL: process.env.LOG_LEVEL || 'info',

  BOT_TOKEN: required('BOT_TOKEN'),
  ADMIN_TELEGRAM_IDS: (process.env.ADMIN_TELEGRAM_IDS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => BigInt(s)),
  SUPPORT_USERNAME: process.env.SUPPORT_USERNAME || '@support',
  BOT_WEBHOOK_URL: process.env.BOT_WEBHOOK_URL || '',

  DATABASE_URL: required('DATABASE_URL'),
  REDIS_URL: process.env.REDIS_URL || 'redis://localhost:6379',

  PORT: parseInt(process.env.PORT || '4000', 10),
  JWT_SECRET: required('JWT_SECRET'),
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '8h',

  WALLET_TRC20: required('WALLET_TRC20'),
  WALLET_ERC20: required('WALLET_ERC20'),

  MIN_USDT: parseFloat(process.env.MIN_USDT || '10'),
  MAX_USDT: parseFloat(process.env.MAX_USDT || '0'), // 0 = unlimited
  ORDER_PREFIX: process.env.ORDER_PREFIX || 'SDX',

  BCRYPT_ROUNDS: parseInt(process.env.BCRYPT_ROUNDS || '12', 10),
  RATE_LIMIT_WINDOW_MS: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000', 10),
  RATE_LIMIT_MAX: parseInt(process.env.RATE_LIMIT_MAX || '30', 10),
};

module.exports = env;
