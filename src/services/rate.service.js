const prisma = require('../config/db');
const redis = require('../config/redis');

const CACHE_KEY = 'rates:tiers';
const CACHE_TTL_SECONDS = 60;

/**
 * Fetch active rate tiers, cached in Redis for 60s to avoid hammering
 * the DB on every "Live Rates" tap or order calculation.
 */
async function getActiveTiers() {
  const cached = await redis.get(CACHE_KEY);
  if (cached) return JSON.parse(cached);

  const tiers = await prisma.rateTier.findMany({
    where: { isActive: true },
    orderBy: { minAmount: 'asc' },
  });

  await redis.set(CACHE_KEY, JSON.stringify(tiers), 'EX', CACHE_TTL_SECONDS);
  return tiers;
}

async function invalidateTierCache() {
  await redis.del(CACHE_KEY);
}

/**
 * Find the tier that applies to a given USDT amount.
 * Tiers are inclusive of minAmount; maxAmount === null means unbounded (e.g. 1000+).
 */
async function getRateForAmount(amount) {
  const tiers = await getActiveTiers();
  const tier = tiers.find((t) => {
    const min = parseFloat(t.minAmount);
    const max = t.maxAmount === null ? Infinity : parseFloat(t.maxAmount);
    return amount >= min && amount <= max;
  });

  if (!tier) {
    throw new Error('No active rate tier found for this amount. Please contact support.');
  }

  return { rate: parseFloat(tier.rate), tierId: tier.id };
}

/**
 * Calculate final INR payout for a given USDT amount + network,
 * applying network fee and any promo bonus.
 */
async function calculateOrder({ amountUsdt, networkFeeInr = 0, promoBonusPercent = 0 }) {
  const { rate } = await getRateForAmount(amountUsdt);
  const bonusMultiplier = 1 + promoBonusPercent / 100;
  const grossInr = amountUsdt * rate * bonusMultiplier;
  const amountInr = Math.max(grossInr - networkFeeInr, 0);

  return {
    rate,
    amountInr: Number(amountInr.toFixed(2)),
    networkFee: Number(networkFeeInr.toFixed(2)),
  };
}

module.exports = { getActiveTiers, getRateForAmount, calculateOrder, invalidateTierCache };
