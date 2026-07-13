const express = require('express');
const prisma = require('../../config/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

router.get('/stats', async (req, res) => {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const [
    totalOrders,
    todayOrders,
    completedOrders,
    pendingOrders,
    cancelledOrders,
    aggregates,
  ] = await Promise.all([
    prisma.order.count(),
    prisma.order.count({ where: { createdAt: { gte: startOfDay } } }),
    prisma.order.count({ where: { status: 'COMPLETED' } }),
    prisma.order.count({
      where: { status: { in: ['PENDING', 'AWAITING_CONFIRMATION', 'VERIFICATION', 'PROCESSING'] } },
    }),
    prisma.order.count({ where: { status: 'CANCELLED' } }),
    prisma.order.aggregate({
      where: { status: 'COMPLETED' },
      _sum: { amountUsdt: true, amountInr: true },
    }),
  ]);

  res.json({
    totalOrders,
    todayOrders,
    completedOrders,
    pendingOrders,
    cancelledOrders,
    totalUsdtPurchased: aggregates._sum.amountUsdt || 0,
    totalInrPaid: aggregates._sum.amountInr || 0,
  });
});

// Revenue analytics — last 14 days, completed orders per day
router.get('/analytics/revenue', async (req, res) => {
  const since = new Date();
  since.setDate(since.getDate() - 14);

  const orders = await prisma.order.findMany({
    where: { status: 'COMPLETED', createdAt: { gte: since } },
    select: { createdAt: true, amountInr: true, amountUsdt: true },
  });

  const byDay = {};
  for (const o of orders) {
    const day = o.createdAt.toISOString().slice(0, 10);
    if (!byDay[day]) byDay[day] = { day, inr: 0, usdt: 0, count: 0 };
    byDay[day].inr += Number(o.amountInr);
    byDay[day].usdt += Number(o.amountUsdt);
    byDay[day].count += 1;
  }

  res.json(Object.values(byDay).sort((a, b) => a.day.localeCompare(b.day)));
});

module.exports = router;
