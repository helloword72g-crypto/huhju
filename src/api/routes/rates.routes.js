const express = require('express');
const prisma = require('../../config/db');
const { requireAuth, requireRole } = require('../middleware/auth');
const { invalidateTierCache } = require('../../services/rate.service');

const router = express.Router();
router.use(requireAuth);

router.get('/tiers', async (req, res) => {
  const tiers = await prisma.rateTier.findMany({ orderBy: { minAmount: 'asc' } });
  res.json(tiers);
});

router.post('/tiers', requireRole('SUPER_ADMIN', 'MANAGER'), async (req, res) => {
  const { minAmount, maxAmount, rate } = req.body;
  if (minAmount === undefined || rate === undefined) {
    return res.status(400).json({ error: 'minAmount and rate are required.' });
  }
  const tier = await prisma.rateTier.create({
    data: { minAmount, maxAmount: maxAmount ?? null, rate },
  });
  await invalidateTierCache();
  res.status(201).json(tier);
});

router.put('/tiers/:id', requireRole('SUPER_ADMIN', 'MANAGER'), async (req, res) => {
  const { minAmount, maxAmount, rate, isActive } = req.body;
  const tier = await prisma.rateTier.update({
    where: { id: req.params.id },
    data: { minAmount, maxAmount, rate, isActive },
  });
  await invalidateTierCache();
  res.json(tier);
});

router.delete('/tiers/:id', requireRole('SUPER_ADMIN'), async (req, res) => {
  await prisma.rateTier.delete({ where: { id: req.params.id } });
  await invalidateTierCache();
  res.status(204).send();
});

// ---- General settings (min/max USDT, network fee defaults, payment method toggles) ----
router.get('/settings', async (req, res) => {
  const settings = await prisma.setting.findMany();
  res.json(Object.fromEntries(settings.map((s) => [s.key, s.value])));
});

router.put('/settings/:key', requireRole('SUPER_ADMIN', 'MANAGER'), async (req, res) => {
  const { value } = req.body;
  const setting = await prisma.setting.upsert({
    where: { key: req.params.key },
    update: { value: String(value) },
    create: { key: req.params.key, value: String(value) },
  });
  res.json(setting);
});

module.exports = router;
