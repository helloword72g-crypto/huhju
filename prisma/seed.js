const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function main() {
  console.log('Seeding rate tiers...');
  const tiers = [
    { minAmount: 10, maxAmount: 49, rate: 92.5 },
    { minAmount: 50, maxAmount: 99, rate: 93.0 },
    { minAmount: 100, maxAmount: 499, rate: 93.5 },
    { minAmount: 500, maxAmount: 999, rate: 94.0 },
    { minAmount: 1000, maxAmount: null, rate: 94.5 },
  ];
  for (const tier of tiers) {
    await prisma.rateTier.upsert({
      where: { id: `seed-${tier.minAmount}` },
      update: tier,
      create: { id: `seed-${tier.minAmount}`, ...tier },
    });
  }

  console.log('Seeding default settings...');
  await prisma.setting.upsert({
    where: { key: 'UPI_ENABLED' },
    update: {},
    create: { key: 'UPI_ENABLED', value: 'true' },
  });
  await prisma.setting.upsert({
    where: { key: 'IMPS_ENABLED' },
    update: {},
    create: { key: 'IMPS_ENABLED', value: 'true' },
  });

  console.log('Creating default super admin (username: admin / password: ChangeMe123!)...');
  const passwordHash = await bcrypt.hash('ChangeMe123!', 12);
  await prisma.admin.upsert({
    where: { username: 'admin' },
    update: {},
    create: { username: 'admin', passwordHash, role: 'SUPER_ADMIN' },
  });

  console.log('✅ Seed complete. CHANGE THE DEFAULT ADMIN PASSWORD IMMEDIATELY.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
