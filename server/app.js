/**
 * VR 全景 - 主入口
 *
 * 目录结构：
 *   /admin        管理后台（登录、场景列表、上传、编辑）
 *   /             公开 VR 浏览页
 *   /uploads/scenes  上传的全景图（公开可访问）
 *   /api/auth     认证
 *   /api/scenes   公开场景查询
 *   /api/admin    后台管理 API（需登录）
 */
const express = require('express');
const session = require('express-session');
const path = require('path');
const fs = require('fs');

const config = require('./config');
const user = require('./user');
const authRoutes = require('./routes/auth');
const sceneRoutes = require('./routes/scenes');

const app = express();

// ---------- 中间件 ----------
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(session({
  secret: config.session.secret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: config.session.cookieMaxAge,
  },
}));

// [DEBUG] 临时调试已移除
app.use((err, req, res, next) => {
  if (err && err.name === 'MulterError') {
    return res.status(400).json({ ok: false, error: '上传失败: ' + err.message });
  }
  next(err);
});

// ---------- 静态资源 ----------
// 注意顺序：更具体的路径 (/uploads/scenes, /admin) 必须先注册，
// 否则 / 这种通用前缀会先匹配到，然后找不到文件直接 404，根本走不到后面的中间件。
// Express app.use(path, static) 会从 URL 剥离 path 前缀，
// 所以 URL 是 /uploads/scenes/xxx.jpg 时，serverDir 必须是 .../uploads/scenes
// 才能让 xxx.jpg 命中文件。

// 上传的全景图（公开可访问）
app.use('/uploads/scenes', express.static(config.upload.serverDir, {
  maxAge: '365d',
  index: false,
  redirect: false,
}));

// 管理后台（/admin）
app.use('/admin', express.static(path.join(__dirname, '..', 'admin'), {
  index: 'login.html',
}));

// 公开前端（/）
app.use('/', express.static(path.join(__dirname, '..', 'public'), {
  index: 'index.html',
}));

// ---------- API 路由 ----------
app.use('/api/auth', authRoutes);
app.use('/api', sceneRoutes);

// ---------- 健康检查 ----------
app.get('/api/health', (req, res) => res.json({ ok: true, ts: Date.now() }));

// ---------- 兜底 404 ----------
app.use((req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ ok: false, error: 'API not found' });
  }
  res.status(404).send('Not found');
});

// ---------- 错误处理 ----------
app.use((err, req, res, next) => {
  console.error('[error]', err);
  if (res.headersSent) return next(err);
  res.status(500).json({ ok: false, error: err.message || '服务器内部错误' });
});

// ---------- 启动 ----------
function start() {
  // 确保上传目录存在
  if (!fs.existsSync(config.upload.serverDir)) {
    fs.mkdirSync(config.upload.serverDir, { recursive: true });
  }
  // 初始化管理员账号
  user.initAdmin(config.admin.username, config.admin.initialPassword);
  // 启动服务
  app.listen(config.port, () => {
    console.log('');
    console.log('========================================');
    console.log('  VR 全景系统已启动');
    console.log('========================================');
    console.log(`  管理后台:    http://localhost:${config.port}/admin/`);
    console.log(`  公开浏览页:  http://localhost:${config.port}/`);
    console.log(`  默认账号:    ${config.admin.username} / ${config.admin.initialPassword}`);
    console.log('========================================');
    console.log('');
  });
}

start();