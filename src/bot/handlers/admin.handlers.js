const env = require('../../config/env');
const prisma = require('../../config/db');
const redis = require('../../config/redis');
const logger = require('../../config/logger');

function isTelegramAdmin(ctx) {
  return env.ADMIN_TELEGRAM_IDS.some((id) => id === BigInt(ctx.from.id));
}

/**
 * /broadcast <message> — sends a message to every non-banned user.
 * Admin-only. Persists a Broadcast record and rate-limits the send loop
 * to stay under Telegram's ~30 msgs/sec cap.
 */
async function broadcastHandler(ctx) {
  if (!isTelegramAdmin(ctx)) return;

  const message = ctx.message.text.replace(/^\/broadcast\s*/i, '').trim();
  if (!message) {
    await ctx.reply('Usage: /broadcast Your message here');
    return;
  }

  const users = await prisma.user.findMany({
    where: { isBanned: false },
    select: { telegramId: true },
  });

  const record = await prisma.broadcast.create({ data: { message } });
  await ctx.reply(`📢 Broadcasting to ${users.length} users...`);

  let sent = 0;
  let failed = 0;

  for (const u of users) {
    try {
      await ctx.telegram.sendMessage(u.telegramId.toString(), message, { parse_mode: 'Markdown' });
      sent++;
    } catch (err) {
      failed++;
      logger.warn(`[broadcast] failed for ${u.telegramId}: ${err.message}`);
    }
    // simple throttle to respect Telegram rate limits
    await new Promise((r) => setTimeout(r, 40));
  }

  await prisma.broadcast.update({
    where: { id: record.id },
    data: { sentCount: sent, failCount: failed },
  });

  await ctx.reply(`✅ Broadcast complete. Sent: ${sent}, Failed: ${failed}`);
}

/**
 * /maintenance on|off — toggles maintenance mode. When on, the generic
 * message middleware (see bot/index.js) short-circuits all non-admin input.
 */
async function maintenanceHandler(ctx) {
  if (!isTelegramAdmin(ctx)) return;

  const arg = ctx.message.text.split(' ')[1]?.toLowerCase();
  if (!['on', 'off'].includes(arg)) {
    await ctx.reply('Usage: /maintenance on|off');
    return;
  }

  await redis.set('bot:maintenance', arg === 'on' ? '1' : '0');
  await ctx.reply(`🛠️ Maintenance mode: ${arg.toUpperCase()}`);
}

async function isMaintenanceMode() {
  const val = await redis.get('bot:maintenance');
  return val === '1';
}

module.exports = { broadcastHandler, maintenanceHandler, isMaintenanceMode, isTelegramAdmin };
