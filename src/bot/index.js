const { Telegraf, Scenes, session } = require('telegraf');
const env = require('../config/env');
const logger = require('../config/logger');
const { rateLimit } = require('./middlewares/rateLimit');
const { checkCaptchaAnswer } = require('./middlewares/captcha');
const { startHandler } = require('./handlers/start.handler');
const {
  liveRatesHandler,
  orderHistoryHandler,
  trackOrderPromptHandler,
  trackOrderLookup,
  supportHandler,
  faqHandler,
  languagePromptHandler,
  languageSelectHandler,
} = require('./handlers/menu.handlers');
const { broadcastHandler, maintenanceHandler, isMaintenanceMode, isTelegramAdmin } = require('./handlers/admin.handlers');
const { sellUsdtScene } = require('./scenes/sellUsdt.scene');
const { t } = require('./i18n');
const { mainMenu } = require('./keyboards');
const { findOrCreateUser } = require('../services/user.service');

const bot = new Telegraf(env.BOT_TOKEN);

const stage = new Scenes.Stage([sellUsdtScene]);

bot.use(session());
bot.use(stage.middleware());
bot.use(rateLimit());

// -------------------------------------------------------------------
// Maintenance mode gate (non-admins get a polite message and nothing else)
// -------------------------------------------------------------------
bot.use(async (ctx, next) => {
  if (await isMaintenanceMode()) {
    if (ctx.from && isTelegramAdmin(ctx)) return next();
    await ctx.reply('🛠️ StakeDX is under maintenance. Please check back shortly.');
    return;
  }
  return next();
});

// -------------------------------------------------------------------
// Captcha gate — runs before anything else for unverified users
// -------------------------------------------------------------------
bot.use(async (ctx, next) => {
  if (!ctx.session) ctx.session = {};
  if (ctx.session.pendingStart) {
    const ok = await checkCaptchaAnswer(ctx);
    if (ok) {
      ctx.session.pendingStart = false;
      const user = await findOrCreateUser(ctx, ctx.session.referralCode);
      ctx.session.lang = user.languageCode;
      await ctx.replyWithMarkdown(t(user.languageCode, 'welcome'), mainMenu(user.languageCode));
    } else {
      await ctx.reply('❌ Incorrect answer. Please try /start again.');
    }
    return; // don't fall through to other handlers until verified
  }
  return next();
});

// -------------------------------------------------------------------
// Commands
// -------------------------------------------------------------------
bot.start(startHandler);
bot.command('broadcast', broadcastHandler);
bot.command('maintenance', maintenanceHandler);

bot.action(/^lang:(en|hi)$/, languageSelectHandler);

// -------------------------------------------------------------------
// Main-menu text routing (keyboard buttons send plain text)
// -------------------------------------------------------------------
bot.hears(['💰 Sell USDT', '💰 USDT बेचें'], (ctx) => ctx.scene.enter('SELL_USDT_SCENE'));
bot.hears(['📜 Order History', '📜 ऑर्डर हिस्ट्री'], orderHistoryHandler);
bot.hears(['🔍 Track Order', '🔍 ऑर्डर ट्रैक करें'], trackOrderPromptHandler);
bot.hears(['📈 Live Rates', '📈 लाइव रेट्स'], liveRatesHandler);
bot.hears(['🆘 Support', '🆘 सहायता'], supportHandler);
bot.hears(['❓ FAQ', '❓ सामान्य प्रश्न'], faqHandler);
bot.hears(['🌐 Language', '🌐 भाषा'], languagePromptHandler);

// -------------------------------------------------------------------
// Generic text fallback (handles "awaiting track id" state)
// -------------------------------------------------------------------
bot.on('text', async (ctx) => {
  if (ctx.session?.awaitingTrackId) {
    ctx.session.awaitingTrackId = false;
    return trackOrderLookup(ctx, ctx.message.text);
  }
  const lang = ctx.session?.lang || 'en';
  await ctx.reply(t(lang, 'menu_sell') + ' — use the menu below.', mainMenu(lang));
});

bot.catch((err, ctx) => {
  logger.error(`[bot] unhandled error for ${ctx.updateType}: ${err.stack || err.message}`);
  ctx.reply('⚠️ Something went wrong. Please try again or contact support.').catch(() => {});
});

module.exports = bot;
