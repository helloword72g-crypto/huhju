const crypto = require('crypto');
const prisma = require('../config/db');

function generateReferralCode() {
  return crypto.randomBytes(4).toString('hex').toUpperCase(); // e.g. "A1B2C3D4"
}

async function findOrCreateUser(ctx, referralCodeUsed) {
  const telegramId = BigInt(ctx.from.id);

  let user = await prisma.user.findUnique({ where: { telegramId } });
  if (user) return user;

  let referredById = null;
  if (referralCodeUsed) {
    const referrer = await prisma.user.findUnique({ where: { referralCode: referralCodeUsed } });
    if (referrer) referredById = referrer.id;
  }

  // Ensure referral code uniqueness with a few retries (collision odds are tiny but non-zero).
  let referralCode;
  for (let i = 0; i < 5; i++) {
    referralCode = generateReferralCode();
    const exists = await prisma.user.findUnique({ where: { referralCode } });
    if (!exists) break;
  }

  user = await prisma.user.create({
    data: {
      telegramId,
      username: ctx.from.username || null,
      firstName: ctx.from.first_name || null,
      lastName: ctx.from.last_name || null,
      languageCode: ctx.from.language_code?.startsWith('hi') ? 'hi' : 'en',
      referralCode,
      referredById,
    },
  });

  return user;
}

async function setLanguage(telegramId, languageCode) {
  return prisma.user.update({
    where: { telegramId: BigInt(telegramId) },
    data: { languageCode },
  });
}

module.exports = { findOrCreateUser, setLanguage };
