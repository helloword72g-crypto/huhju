const prisma = require('../config/db');
const logger = require('../config/logger');

async function logAction({ actorType, userId = null, adminId = null, action, meta = {}, ip = null }) {
  try {
    await prisma.auditLog.create({
      data: { actorType, userId, adminId, action, meta, ip },
    });
  } catch (err) {
    // Audit logging must never crash the main flow — log and move on.
    logger.error(`[audit] failed to write log for action=${action}: ${err.message}`);
  }
}

module.exports = { logAction };
