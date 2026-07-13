const express = require('express');
const prisma = require('../../config/db');
const { requireAuth } = require('../middleware/auth');
const { transitionStatus } = require('../../services/order.service');
const { notifyOrderStatus } = require('../../services/notification.service');

const router = express.Router();
router.use(requireAuth);

// `bot` is attached to req by the server bootstrap so we can push
// Telegram notifications from REST actions (see api/server.js).

// GET /api/orders?search=&status=&page=&limit=
router.get('/', async (req, res) => {
  const { search, status, page = 1, limit = 20 } = req.query;

  const where = {};
  if (status) where.status = status;
  if (search) {
    where.OR = [
      { orderNumber: { contains: search, mode: 'insensitive' } },
      { txid: { contains: search, mode: 'insensitive' } },
      { user: { username: { contains: search, mode: 'insensitive' } } },
    ];
  }

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: { user: true, payoutDetail: true },
      orderBy: { createdAt: 'desc' },
      skip: (Number(page) - 1) * Number(limit),
      take: Number(limit),
    }),
    prisma.order.count({ where }),
  ]);

  res.json({ orders, total, page: Number(page), limit: Number(limit) });
});

router.get('/:id', async (req, res) => {
  const order = await prisma.order.findUnique({
    where: { id: req.params.id },
    include: { user: true, payoutDetail: true, handledBy: true },
  });
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  res.json(order);
});

// POST /api/orders/:id/status  { status, note }
router.post('/:id/status', async (req, res) => {
  const { status, note } = req.body;
  try {
    const order = await transitionStatus({
      orderId: req.params.id,
      newStatus: status,
      adminId: req.admin.id,
      adminNote: note,
    });

    const user = await prisma.user.findUnique({ where: { id: order.userId } });
    if (req.app.locals.bot) {
      notifyOrderStatus(req.app.locals.bot, user.telegramId, order);
    }

    res.json(order);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// GET /api/orders/export/csv?status=&from=&to=
router.get('/export/csv', async (req, res) => {
  const { status, from, to } = req.query;
  const where = {};
  if (status) where.status = status;
  if (from || to) {
    where.createdAt = {};
    if (from) where.createdAt.gte = new Date(from);
    if (to) where.createdAt.lte = new Date(to);
  }

  const orders = await prisma.order.findMany({
    where,
    include: { user: true },
    orderBy: { createdAt: 'desc' },
  });

  const header = 'OrderNumber,TelegramUsername,AmountUSDT,Network,RateApplied,AmountINR,Status,TXID,CreatedAt\n';
  const rows = orders
    .map((o) =>
      [
        o.orderNumber,
        o.user.username || o.user.telegramId,
        o.amountUsdt,
        o.network,
        o.rateApplied,
        o.amountInr,
        o.status,
        o.txid || '',
        o.createdAt.toISOString(),
      ].join(',')
    )
    .join('\n');

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="orders_export.csv"');
  res.send(header + rows);
});

module.exports = router;
