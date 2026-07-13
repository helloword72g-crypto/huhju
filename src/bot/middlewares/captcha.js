const redis = require('../../config/redis');

/**
 * Lightweight math captcha shown once per new Telegram user before they can
 * use the bot. Answer is cached in Redis for 5 minutes; verified flag is
 * cached for 30 days so returning users aren't asked again.
 */
async function needsCaptcha(telegramId) {
  const verified = await redis.get(`captcha:verified:${telegramId}`);
  return !verified;
}

async function issueCaptcha(ctx) {
  const a = Math.floor(Math.random() * 8) + 1;
  const b = Math.floor(Math.random() * 8) + 1;
  const answer = a + b;

  await redis.set(`captcha:pending:${ctx.from.id}`, answer, 'EX', 300);
  await ctx.reply(`🔐 Quick check — what is ${a} + ${b}?`);
}

async function checkCaptchaAnswer(ctx) {
  const pending = await redis.get(`captcha:pending:${ctx.from.id}`);
  if (!pending) return false;

  const text = ctx.message?.text?.trim();
  if (text === pending) {
    await redis.del(`captcha:pending:${ctx.from.id}`);
    await redis.set(`captcha:verified:${ctx.from.id}`, '1', 'EX', 60 * 60 * 24 * 30);
    return true;
  }
  return false;
}

module.exports = { needsCaptcha, issueCaptcha, checkCaptchaAnswer };
