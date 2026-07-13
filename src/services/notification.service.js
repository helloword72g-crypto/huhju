const logger = require('../config/logger');

const STATUS_MESSAGES = {
  PENDING: (o) =>
    `🆕 *Order Created*\nOrder ID: \`${o.orderNumber}\`\nAmount: ${o.amountUsdt} USDT (${o.network})\nSend USDT to the wallet shown, then submit your TXID.`,
  AWAITING_CONFIRMATION: (o) =>
    `📨 *Order Submitted*\nOrder ID: \`${o.orderNumber}\`\nYour TXID and payout details were received. We're verifying your transaction.`,
  PAYMENT_RECEIVED: (o) =>
    `✅ *USDT Received*\nOrder ID: \`${o.orderNumber}\`\nWe've detected your USDT. Moving to verification.`,
  VERIFICATION: (o) =>
    `🔍 *Verification Started*\nOrder ID: \`${o.orderNumber}\`\nOur team is verifying your transaction. This usually takes a few minutes.`,
  PROCESSING: (o) =>
    `⚙️ *Processing Payout*\nOrder ID: \`${o.orderNumber}\`\nVerification complete. Your INR payout is being processed.`,
  COMPLETED: (o) =>
    `🎉 *Order Completed*\nOrder ID: \`${o.orderNumber}\`\n₹${o.amountInr} has been sent to your account. Thank you for using StakeDX!`,
  REJECTED: (o) =>
    `❌ *Order Rejected*\nOrder ID: \`${o.orderNumber}\`\nReason: ${o.adminNote || 'Please contact support.'}`,
  CANCELLED: (o) => `🚫 *Order Cancelled*\nOrder ID: \`${o.orderNumber}\``,
  HOLD: (o) =>
    `⏸️ *Order On Hold*\nOrder ID: \`${o.orderNumber}\`\nReason: ${o.adminNote || 'Under review.'}`,
};

/**
 * Sends a status-change notification to the user via the bot instance.
 * `bot` is the Telegraf instance, injected at call time to avoid circular imports.
 */
async function notifyOrderStatus(bot, telegramId, order) {
  const builder = STATUS_MESSAGES[order.status];
  if (!builder) return;

  try {
    await bot.telegram.sendMessage(telegramId.toString(), builder(order), {
      parse_mode: 'Markdown',
    });
  } catch (err) {
    logger.error(`[notify] failed to message ${telegramId}: ${err.message}`);
  }
}

module.exports = { notifyOrderStatus };
