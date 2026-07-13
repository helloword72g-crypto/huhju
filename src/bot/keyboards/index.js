const { Markup } = require('telegraf');
const { t } = require('../i18n');

function mainMenu(lang) {
  return Markup.keyboard([
    [t(lang, 'menu_sell')],
    [t(lang, 'menu_history'), t(lang, 'menu_track')],
    [t(lang, 'menu_rates'), t(lang, 'menu_support')],
    [t(lang, 'menu_faq'), t(lang, 'menu_lang')],
  ]).resize();
}

function networkKeyboard() {
  return Markup.inlineKeyboard([
    [Markup.button.callback('TRC20 (Tron)', 'network:TRC20')],
    [Markup.button.callback('ERC20 (Ethereum)', 'network:ERC20')],
  ]);
}

function confirmKeyboard(lang) {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback(t(lang, 'confirm'), 'order:confirm'),
      Markup.button.callback(t(lang, 'cancel'), 'order:cancel'),
    ],
  ]);
}

function submitTxidKeyboard(lang, orderId) {
  return Markup.inlineKeyboard([
    [Markup.button.callback(t(lang, 'submit_txid'), `txid:start:${orderId}`)],
  ]);
}

function payoutMethodKeyboard(lang) {
  return Markup.inlineKeyboard([
    [Markup.button.callback(t(lang, 'payout_upi'), 'payout:UPI')],
    [Markup.button.callback(t(lang, 'payout_bank'), 'payout:BANK')],
  ]);
}

function languageKeyboard() {
  return Markup.inlineKeyboard([
    [Markup.button.callback('English', 'lang:en'), Markup.button.callback('हिंदी', 'lang:hi')],
  ]);
}

module.exports = {
  mainMenu,
  networkKeyboard,
  confirmKeyboard,
  submitTxidKeyboard,
  payoutMethodKeyboard,
  languageKeyboard,
};
