const cron = require('node-cron');
const { execSync } = require('child_process');
const logger = require('../config/logger');
const prisma = require('../config/db');
const { invalidateTierCache } = require('../services/rate.service');

function scheduleJobs(bot) {
  // Refresh the rate cache every 5 minutes so admin rate edits propagate
  // even if the cache-invalidation call from the API is ever missed.
  cron.schedule('*/5 * * * *', async () => {
    await invalidateTierCache();
    logger.info('[cron] rate cache refreshed');
  });

  // Daily analytics summary sent to configured admin Telegram IDs.
  cron.schedule('0 9 * * *', async () => {
    const env = require('../config/env');
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const yesterday = new Date(startOfDay);
    yesterday.setDate(yesterday.getDate() - 1);

    const [count, sum] = await Promise.all([
      prisma.order.count({
        where: { createdAt: { gte: yesterday, lt: startOfDay }, status: 'COMPLETED' },
      }),
      prisma.order.aggregate({
        where: { createdAt: { gte: yesterday, lt: startOfDay }, status: 'COMPLETED' },
        _sum: { amountInr: true, amountUsdt: true },
      }),
    ]);

    const msg = `📊 *Daily Summary*\nCompleted Orders: ${count}\nUSDT: ${sum._sum.amountUsdt || 0}\nINR Paid: ₹${sum._sum.amountInr || 0}`;

    for (const id of env.ADMIN_TELEGRAM_IDS) {
      bot.telegram.sendMessage(id.toString(), msg, { parse_mode: 'Markdown' }).catch(() => {});
    }
    logger.info('[cron] daily analytics sent');
  });

  // Nightly DB backup reminder / pg_dump trigger. Real backup storage
  // (S3, GCS, etc.) should be configured in the shell script this calls —
  // left as a hook so you can plug in your own storage credentials.
  cron.schedule('30 2 * * *', () => {
    try {
      execSync('bash scripts/backup.sh', { stdio: 'inherit' });
      logger.info('[cron] backup script executed');
    } catch (err) {
      logger.error(`[cron] backup failed: ${err.message}`);
    }
  });
}

module.exports = { scheduleJobs };
