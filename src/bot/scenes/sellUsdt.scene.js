const { Scenes, Markup } = require('telegraf');
const env = require('../../config/env');
const { t } = require('../i18n');
const {
  networkKeyboard,
  confirmKeyboard,
  submitTxidKeyboard,
  payoutMethodKeyboard,
  mainMenu,
} = require('../keyboards');
const { calculateOrder } = require('../../services/rate.service');
const { createOrder, attachTxidAndPayout } = require('../../services/order.service');
const { isValidTxid, isValidUpi, isValidIfsc } = require('../utils/order.utils');
const prisma = require('../../config/db');

// ---------------------------------------------------------------------
// STEP 1: Ask amount
// ---------------------------------------------------------------------
async function stepAskAmount(ctx) {
  const lang = ctx.session.lang || 'en';
  await ctx.reply(t(lang, 'ask_amount', { min: env.MIN_USDT }), Markup.removeKeyboard());
  return ctx.wizard.next();
}

// ---------------------------------------------------------------------
// STEP 2: Validate amount, ask network
// ---------------------------------------------------------------------
async function stepAskNetwork(ctx) {
  const lang = ctx.session.lang || 'en';
  const text = ctx.message?.text?.trim();
  const amount = parseFloat(text);

  if (!text || isNaN(amount) || amount <= 0) {
    await ctx.reply(t(lang, 'invalid_amount'));
    return; // stay on this step
  }
  if (amount < env.MIN_USDT) {
    await ctx.reply(t(lang, 'amount_too_low', { min: env.MIN_USDT }));
    return;
  }
  if (env.MAX_USDT > 0 && amount > env.MAX_USDT) {
    await ctx.reply(t(lang, 'amount_too_high', { max: env.MAX_USDT }));
    return;
  }

  ctx.wizard.state.amountUsdt = amount;
  await ctx.reply(t(lang, 'ask_network'), networkKeyboard());
  return ctx.wizard.next();
}

// ---------------------------------------------------------------------
// STEP 3: Handle network selection, show rate preview
// ---------------------------------------------------------------------
async function stepShowPreview(ctx) {
  const lang = ctx.session.lang || 'en';

  if (!ctx.callbackQuery || !ctx.callbackQuery.data?.startsWith('network:')) {
    return; // wait for a valid callback
  }
  const network = ctx.callbackQuery.data.split(':')[1];
  await ctx.answerCbQuery();

  const { amountUsdt } = ctx.wizard.state;
  const { rate, amountInr, networkFee } = await calculateOrder({ amountUsdt });

  ctx.wizard.state.network = network;
  ctx.wizard.state.rate = rate;
  ctx.wizard.state.amountInr = amountInr;
  ctx.wizard.state.networkFee = networkFee;

  await ctx.editMessageText(
    t(lang, 'rate_preview', {
      amount: amountUsdt,
      network,
      rate,
      fee: networkFee,
      inr: amountInr,
    }),
    { parse_mode: 'Markdown', ...confirmKeyboard(lang) }
  );

  return ctx.wizard.next();
}

// ---------------------------------------------------------------------
// STEP 4: Confirm -> create order, show wallet address
// ---------------------------------------------------------------------
async function stepConfirmOrder(ctx) {
  const lang = ctx.session.lang || 'en';

  if (!ctx.callbackQuery) return;
  const action = ctx.callbackQuery.data;
  await ctx.answerCbQuery();

  if (action === 'order:cancel') {
    await ctx.editMessageText(t(lang, 'cancel'));
    return ctx.scene.leave();
  }

  if (action !== 'order:confirm') return;

  const user = await prisma.user.findUnique({ where: { telegramId: BigInt(ctx.from.id) } });
  const { amountUsdt, network } = ctx.wizard.state;

  const order = await createOrder({ userId: user.id, amountUsdt, network });
  ctx.wizard.state.orderId = order.id;

  await ctx.editMessageText(
    t(lang, 'order_created', {
      orderNumber: order.orderNumber,
      amount: amountUsdt,
      network,
      wallet: order.companyWallet,
    }),
    { parse_mode: 'Markdown', ...submitTxidKeyboard(lang, order.id) }
  );

  return ctx.wizard.next();
}

// ---------------------------------------------------------------------
// STEP 5: Wait for "Submit TXID" tap, then ask for TXID text
// ---------------------------------------------------------------------
async function stepAskTxid(ctx) {
  const lang = ctx.session.lang || 'en';

  if (ctx.callbackQuery?.data?.startsWith('txid:start:')) {
    await ctx.answerCbQuery();
    await ctx.reply(t(lang, 'ask_txid'));
    return ctx.wizard.next();
  }
  // ignore other input while waiting for the button tap
}

// ---------------------------------------------------------------------
// STEP 6: Validate TXID, ask payout method
// ---------------------------------------------------------------------
async function stepAskPayoutMethod(ctx) {
  const lang = ctx.session.lang || 'en';
  const txid = ctx.message?.text?.trim();
  const { network } = ctx.wizard.state;

  if (!isValidTxid(txid, network)) {
    await ctx.reply(t(lang, 'invalid_txid', { network }));
    return;
  }

  ctx.wizard.state.txid = txid;
  await ctx.reply(t(lang, 'ask_payout_method'), payoutMethodKeyboard(lang));
  return ctx.wizard.next();
}

// ---------------------------------------------------------------------
// STEP 7: Branch on payout method
// ---------------------------------------------------------------------
async function stepPayoutBranch(ctx) {
  const lang = ctx.session.lang || 'en';
  if (!ctx.callbackQuery?.data?.startsWith('payout:')) return;

  const method = ctx.callbackQuery.data.split(':')[1]; // UPI | BANK
  await ctx.answerCbQuery();
  ctx.wizard.state.payoutMethod = method;

  if (method === 'UPI') {
    await ctx.reply(t(lang, 'ask_upi'));
    ctx.wizard.state.payoutStep = 'upi';
  } else {
    await ctx.reply(t(lang, 'ask_bank_name'));
    ctx.wizard.state.payoutStep = 'bank_name';
  }
  return ctx.wizard.next();
}

// ---------------------------------------------------------------------
// STEP 8: Collect payout details (multi-field for bank, single for UPI)
// ---------------------------------------------------------------------
async function stepCollectPayoutDetails(ctx) {
  const lang = ctx.session.lang || 'en';
  const text = ctx.message?.text?.trim();
  const state = ctx.wizard.state;

  if (state.payoutMethod === 'UPI') {
    if (!isValidUpi(text)) {
      await ctx.reply(t(lang, 'invalid_upi'));
      return;
    }
    state.upiId = text;
    return finalizeOrder(ctx);
  }

  // Bank flow: name -> account number -> IFSC
  if (state.payoutStep === 'bank_name') {
    state.accountName = text;
    state.payoutStep = 'bank_account';
    await ctx.reply(t(lang, 'ask_bank_account'));
    return;
  }
  if (state.payoutStep === 'bank_account') {
    if (!/^\d{6,20}$/.test(text)) {
      await ctx.reply(t(lang, 'invalid_amount')); // reuse generic invalid msg
      return;
    }
    state.accountNumber = text;
    state.payoutStep = 'bank_ifsc';
    await ctx.reply(t(lang, 'ask_bank_ifsc'));
    return;
  }
  if (state.payoutStep === 'bank_ifsc') {
    if (!isValidIfsc(text)) {
      await ctx.reply(t(lang, 'invalid_ifsc'));
      return;
    }
    state.ifsc = text.toUpperCase();
    return finalizeOrder(ctx);
  }
}

// ---------------------------------------------------------------------
// Finalize: persist payout details + attach to order
// ---------------------------------------------------------------------
async function finalizeOrder(ctx) {
  const lang = ctx.session.lang || 'en';
  const state = ctx.wizard.state;
  const user = await prisma.user.findUnique({ where: { telegramId: BigInt(ctx.from.id) } });

  const payoutDetail = await prisma.payoutDetail.create({
    data:
      state.payoutMethod === 'UPI'
        ? { userId: user.id, method: 'UPI', upiId: state.upiId }
        : {
            userId: user.id,
            method: 'IMPS',
            accountName: state.accountName,
            accountNumber: state.accountNumber,
            ifsc: state.ifsc,
          },
  });

  const order = await attachTxidAndPayout({
    orderId: state.orderId,
    txid: state.txid,
    payoutDetailId: payoutDetail.id,
  });

  await ctx.reply(t(lang, 'order_submitted', { orderNumber: order.orderNumber }), mainMenu(lang));
  return ctx.scene.leave();
}

const sellUsdtScene = new Scenes.WizardScene(
  'SELL_USDT_SCENE',
  stepAskAmount,
  stepAskNetwork,
  stepShowPreview,
  stepConfirmOrder,
  stepAskTxid,
  stepAskPayoutMethod,
  stepPayoutBranch,
  stepCollectPayoutDetails
);

module.exports = { sellUsdtScene };
