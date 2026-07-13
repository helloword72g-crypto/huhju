const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const prisma = require('../../config/db');
const env = require('../../config/env');
const { logAction } = require('../../services/audit.service');

const router = express.Router();

// Tighter rate limit specifically on login to blunt brute-force attempts.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: 'Too many login attempts. Try again later.' },
});

router.post('/login', loginLimiter, async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'username and password are required.' });
  }

  const admin = await prisma.admin.findUnique({ where: { username } });
  if (!admin || !admin.isActive) {
    return res.status(401).json({ error: 'Invalid credentials.' });
  }

  const valid = await bcrypt.compare(password, admin.passwordHash);
  if (!valid) {
    await logAction({ actorType: 'ADMIN', adminId: admin.id, action: 'LOGIN_FAILED', ip: req.ip });
    return res.status(401).json({ error: 'Invalid credentials.' });
  }

  // NOTE: TOTP (2FA) verification step goes here if admin.totpSecret is set —
  // see docs/2FA-SETUP.md for wiring `otplib` in. Left as an integration point
  // so you can decide whether 2FA is mandatory per-role.

  await prisma.admin.update({ where: { id: admin.id }, data: { lastLoginAt: new Date() } });
  await logAction({ actorType: 'ADMIN', adminId: admin.id, action: 'LOGIN_SUCCESS', ip: req.ip });

  const token = jwt.sign(
    { id: admin.id, username: admin.username, role: admin.role },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );

  res.json({ token, admin: { id: admin.id, username: admin.username, role: admin.role } });
});

module.exports = router;
