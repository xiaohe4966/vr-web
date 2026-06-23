/**
 * 认证路由：登录、登出、获取当前用户
 */
const express = require('express');
const router = express.Router();
const user = require('../user');

/**
 * POST /api/auth/login
 * body: { username, password }
 */
router.post('/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ ok: false, error: '用户名和密码不能为空' });
  }
  const u = user.verify(username, password);
  if (!u) {
    return res.status(401).json({ ok: false, error: '用户名或密码错误' });
  }
  req.session.userId = u.id;
  req.session.username = u.username;
  res.json({ ok: true, user: u });
});

/**
 * POST /api/auth/logout
 */
router.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('connect.sid');
    res.json({ ok: true });
  });
});

/**
 * GET /api/auth/me - 获取当前登录用户
 */
router.get('/me', (req, res) => {
  if (req.session && req.session.userId) {
    return res.json({ ok: true, user: { id: req.session.userId, username: req.session.username } });
  }
  res.status(401).json({ ok: false, error: '未登录' });
});

module.exports = router;