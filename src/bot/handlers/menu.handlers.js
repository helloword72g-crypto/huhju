const { t } = require('../i18n');
const { getActiveTiers } = require('../../services/rate.service');
const { getOrderByNumber, getUserOrders } = require('../../services/order.service');
const { setLanguage } = require('../../services/user.service');
const { languageKeyboard, mainMenu } = require('../keyboards');
const prisma = require('../../config/db');
const env = require('../../config/env');

const STATUS_EMOJI = {
  PENDING: '🟡',
  AWAITING_CONFIRMATION: '🟠',
  PAYMENT_RECEIVED: '🔵',
  VERIFICATION: '🔍',
  PROCESSING: '⚙️',
  COMPLETED: '✅',
  REJECTED: '❌',
  CANCELLED: '🚫',
  HOLD: '⏸️',
};

async function liveRatesHandler(ctx) {
  const lang = ctx.session.lang || 'en';
  const tiers = await getActiveTiers();

  if (!tiers.length) {
    await ctx.reply('Rates are being updated. Please check back shortly.');
    return;
  }

  const lines = tiers.map((tier) => {
    const max = tier.maxAmount ? `${tier.maxAmount}` : '∞';
    return `• ${tier.minAmount} - ${max} USDT → ₹${tier.rate}/USDT`;
  });

  await ctx.replyWithMarkdown(
    `📈 *Live Rates*\n\n${lines.join('\n')}\n\n_Rates update automatically and may vary slightly at order time._`
  );
}

async function orderHistoryHandler(ctx) {
  const lang = ctx.session.lang || 'en';
  const user = await prisma.user.findUnique({ where: { telegramId: BigInt(ctx.from.id) } });
  const orders = await getUserOrders(user.id, 10);

  if (!orders.length) {
    await ctx.reply(t(lang, 'no_orders'));
    return;
  }

  const lines = orders.map(
    (o) =>
      `${STATUS_EMOJI[o.status] || ''} \`${o.orderNumber}\` — ${o.amountUsdt} USDT (${o.network}) — ${o.status} — ${o.createdAt.toISOString().slice(0, 10)}`
  );

  await ctx.replyWithMarkdown(`📜 *Order History*\n\n${lines.join('\n')}`);
}

// Simple "awaiting order id" flag stored in session, consumed by the
// generic text handler in bot/index.js
async function trackOrderPromptHandler(ctx) {
  const lang = ctx.session.lang || 'en';
  ctx.session.awaitingTrackId = true;
  await ctx.reply(t(lang, 'ask_track_id'));
}

async function trackOrderLookup(ctx, orderNumber) {
  const lang = ctx.session.lang || 'en';
  const order = await getOrderByNumber(orderNumber.trim().toUpperCase());

  if (!order) {
    await ctx.reply(t(lang, 'order_not_found'));
    return;
  }

  await ctx.replyWithMarkdown(
    `${STATUS_EMOJI[order.status] || ''} *Order ${order.orderNumber}*\n\nAmount: ${order.amountUsdt} USDT (${order.network})\nStatus: *${order.status}*\nINR Payout: ₹${order.amountInr}\n${order.txid ? `TXID: \`${order.txid}\`` : ''}`
  );
}

async function supportHandler(ctx) {
  const lang = ctx.session.lang || 'en';
  await ctx.reply(t(lang, 'support_msg', { support: env.SUPPORT_USERNAME }));
}

async function faqHandler(ctx) {
  const lang = ctx.session.lang || 'en';
  const faqText =
    lang === 'hi'
      ? '❓ *सामान्य प्रश्न*\n\n*न्यूनतम राशि?* ' +
        env.MIN_USDT +
        ' USDT\n*पेआउट कितनी जल्दी?* सत्यापन के बाद आमतौर पर 15-30 मिनट।\n*कौन से नेटवर्क सपोर्टेड हैं?* TRC20 और ERC20।'
      : `❓ *FAQ*\n\n*Minimum amount?* ${env.MIN_USDT} USDT\n*How fast is payout?* Usually 15-30 minutes after verification.\n*Which networks are supported?* TRC20 and ERC20.`;

  await ctx.replyWithMarkdown(faqText);
}

async function languagePromptHandler(ctx) {
  await ctx.reply('🌐 Choose language / भाषा चुनें:', languageKeyboard());
}

async function languageSelectHandler(ctx) {
  const lang = ctx.callbackQuery.data.split(':')[1]; // en | hi
  await ctx.answerCbQuery();
  await setLanguage(ctx.from.id, lang);
  ctx.session.lang = lang;
  await ctx.editMessageText(lang === 'hi' ? '✅ भाषा हिंदी में सेट हो गई।' : '✅ Language set to English.');
  await ctx.reply(t(lang, 'welcome'), { parse_mode: 'Markdown', ...mainMenu(lang) });
}

module.exports = {
  liveRatesHandler,
  orderHistoryHandler,
  trackOrderPromptHandler,
  trackOrderLookup,
  supportHandler,
  faqHandler,
  languagePromptHandler,
  languageSelectHandler,
};
