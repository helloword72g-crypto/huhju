const { PrismaClient } = require('@prisma/client');
const env = require('./env');

// Single shared Prisma instance (avoids exhausting DB connections in dev with hot-reload)
const globalForPrisma = global;

const prisma =
  globalForPrisma.__stakedxPrisma ||
  new PrismaClient({
    log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (env.NODE_ENV !== 'production') {
  globalForPrisma.__stakedxPrisma = prisma;
}

module.exports = prisma;
