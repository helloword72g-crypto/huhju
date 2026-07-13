const { findOrCreateUser } = require('../../services/user.service');
const { needsCaptcha, issueCaptcha } = require('../middlewares/captcha');
const { t } = require('../i18n');
const { mainMenu } = require('../keyboards');

async function startHandler(ctx) {
  if (await needsCaptcha(ctx.from.id)) {
    ctx.session.pendingStart = true;
    ctx.session.referralCode = ctx.startPayload || null;
    return issueCaptcha(ctx);
  }

  const referralCode = ctx.startPayload || null;
  const user = await findOrCreateUser(ctx, referralCode);
  ctx.session.lang = user.languageCode;

  await ctx.replyWithMarkdown(t(user.languageCode, 'welcome'), mainMenu(user.languageCode));
}

module.exports = { startHandler };
