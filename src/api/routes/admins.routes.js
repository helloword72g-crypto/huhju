const express = require('express');
const bcrypt = require('bcryptjs');
const prisma = require('../../config/db');
const env = require('../../config/env');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

// Only SUPER_ADMIN can create/manage other admins.
router.get('/', requireRole('SUPER_ADMIN'), async (req, res) => {
  const admins = await prisma.admin.findMany({
    select: { id: true, username: true, role: true, isActive: true, lastLoginAt: true, createdAt: true },
  });
  res.json(admins);
});

router.post('/', requireRole('SUPER_ADMIN'), async (req, res) => {
  const { username, password, role } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'username and password are required.' });
  }
  const passwordHash = await bcrypt.hash(password, env.BCRYPT_ROUNDS);
  const admin = await prisma.admin.create({
    data: { username, passwordHash, role: role || 'SUPPORT' },
  });
  res.status(201).json({ id: admin.id, username: admin.username, role: admin.role });
});

router.put('/:id/deactivate', requireRole('SUPER_ADMIN'), async (req, res) => {
  const admin = await prisma.admin.update({
    where: { id: req.params.id },
    data: { isActive: false },
  });
  res.json({ id: admin.id, isActive: admin.isActive });
});

module.exports = router;
