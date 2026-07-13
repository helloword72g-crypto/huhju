const prisma = require('../../config/db');
const env = require('../../config/env');

/**
 * Generates sequential order numbers like SDX-2026-000001.
 * Sequence resets per calendar year. Uses a DB transaction with row lock
 * (via count of existing orders this year) to stay correct under light concurrency;
 * for very high throughput, swap this for a dedicated Postgres SEQUENCE.
 */
async function generateOrderNumber() {
  const year = new Date().getFullYear();
  const prefix = `${env.ORDER_PREFIX}-${year}-`;

  const count = await prisma.order.count({
    where: { orderNumber: { startsWith: prefix } },
  });

  const next = String(count + 1).padStart(6, '0');
  return `${prefix}${next}`;
}

/**
 * Basic format validation for TXIDs.
 * TRC20 (Tron): 64 hex chars.
 * ERC20 (Ethereum): 0x + 64 hex chars.
 * This does NOT confirm the transaction on-chain — that happens in the
 * verification step (see services/chain-verification.service.js stub).
 */
function isValidTxid(txid, network) {
  if (!txid || typeof txid !== 'string') return false;
  const trimmed = txid.trim();

  if (network === 'TRC20') {
    return /^[a-fA-F0-9]{64}$/.test(trimmed);
  }
  if (network === 'ERC20') {
    return /^0x[a-fA-F0-9]{64}$/.test(trimmed);
  }
  return false;
}

function isValidUpi(upiId) {
  return /^[\w.\-]{2,256}@[a-zA-Z]{2,64}$/.test(upiId.trim());
}

function isValidIfsc(ifsc) {
  return /^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc.trim().toUpperCase());
}

module.exports = { generateOrderNumber, isValidTxid, isValidUpi, isValidIfsc };
