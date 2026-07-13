const env = require('./config/env');
const logger = require('./config/logger');
const bot = require('./bot');
const createServer = require('./api/server');
const { scheduleJobs } = require('./jobs');

async function main() {
  const app = createServer(bot);

  app.listen(env.PORT, () => {
    logger.info(`[api] StakeDX Admin API listening on port ${env.PORT}`);
  });

  if (env.BOT_WEBHOOK_URL) {
    await bot.launch({
      webhook: { domain: env.BOT_WEBHOOK_URL, port: env.PORT + 1 },
    });
    logger.info(`[bot] launched via webhook at ${env.BOT_WEBHOOK_URL}`);
  } else {
    await bot.launch();
    logger.info('[bot] launched via long polling');
  }

  scheduleJobs(bot);

  process.once('SIGINT', () => {
    logger.info('SIGINT received, shutting down...');
    bot.stop('SIGINT');
    process.exit(0);
  });
  process.once('SIGTERM', () => {
    logger.info('SIGTERM received, shutting down...');
    bot.stop('SIGTERM');
    process.exit(0);
  });
}

main().catch((err) => {
  logger.error(`[fatal] ${err.stack || err.message}`);
  process.exit(1);
});
