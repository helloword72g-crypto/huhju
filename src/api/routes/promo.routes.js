const express = require('express');
const prisma = require('../../config/db');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  const promos = await prisma.promoCode.findMany({ orderBy: { createdAt: 'desc' } });
  res.json(promos);
});

router.post('/', requireRole('SUPER_ADMIN', 'MANAGER'), async (req, res) => {
  const { code, bonusPercent, maxUses, expiresAt } = req.body;
  if (!code) return res.status(400).json({ error: 'code is required.' });

  const promo = await prisma.promoCode.create({
    data: {
      code: code.toUpperCase(),
      bonusPercent: bonusPercent || 0,
      maxUses: maxUses || null,
      expiresAt: expiresAt ? new Date(expiresAt) : null,
    },
  });
  res.status(201).json(promo);
});

router.put('/:id/toggle', requireRole('SUPER_ADMIN', 'MANAGER'), async (req, res) => {
  const existing = await prisma.promoCode.findUnique({ where: { id: req.params.id } });
  if (!existing) return res.status(404).json({ error: 'Promo not found.' });

  const promo = await prisma.promoCode.update({
    where: { id: req.params.id },
    data: { isActive: !existing.isActive },
  });
  res.json(promo);
});

module.exports = router;
