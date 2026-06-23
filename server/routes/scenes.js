/**
 * 场景路由：
 * - 公开：GET /api/scenes, GET /api/scenes/:id
 * - 后台：POST/PUT/DELETE /api/admin/scenes/*
 */
const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const router = express.Router();

const config = require('../config');
const scene = require('../scene');
const { requireAuth } = require('../middleware/auth');

// ---------- multer 配置 ----------
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, config.upload.serverDir),
  filename: (req, file, cb) => {
    // 文件名：timestamp-randomstring.扩展名，避免中文/特殊字符问题
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    const base = path.basename(file.originalname, ext).replace(/[^\w\-]+/g, '_').slice(0, 40);
    const unique = Date.now() + '-' + Math.random().toString(36).slice(2, 8);
    cb(null, `${base}-${unique}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: config.upload.maxFileSize },
  fileFilter: (req, file, cb) => {
    if (config.upload.allowedMimeTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`不支持的文件类型: ${file.mimetype}（仅允许 jpg/png/webp）`));
    }
  },
});

// ============ 公开 API ============

/**
 * GET /api/scenes - 列出所有场景（公开）
 */
router.get('/scenes', (req, res) => {
  res.json({ ok: true, data: scene.listAll() });
});

/**
 * GET /api/scenes/:id - 获取单个场景（公开）
 */
router.get('/scenes/:id', (req, res) => {
  const s = scene.getById(req.params.id);
  if (!s) return res.status(404).json({ ok: false, error: '场景不存在' });
  res.json({ ok: true, data: s });
});

// ============ 后台 API（需登录） ============

/**
 * POST /api/admin/scenes
 * multipart/form-data: image (file), name, description
 * 上传全景图并创建场景
 */
router.post('/admin/scenes', requireAuth, (req, res, next) => {
  upload.single('image')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ ok: false, error: err.message });
    }
    if (!req.file) {
      return res.status(400).json({ ok: false, error: '请上传图片文件' });
    }
    const { name, description } = req.body;
    const imageUrl = config.upload.publicUrlPrefix + req.file.filename;
    try {
      const created = scene.create({ name, description, imageUrl });
      res.json({ ok: true, data: created });
    } catch (e) {
      // 创建失败，回滚已上传的文件
      try { fs.unlinkSync(req.file.path); } catch (_) {}
      res.status(500).json({ ok: false, error: '创建场景失败: ' + e.message });
    }
  });
});

/**
 * PUT /api/admin/scenes/:id
 * body: { name?, description? }
 */
router.put('/admin/scenes/:id', requireAuth, (req, res) => {
  const updated = scene.update(req.params.id, req.body || {});
  if (!updated) return res.status(404).json({ ok: false, error: '场景不存在' });
  res.json({ ok: true, data: updated });
});

/**
 * PUT /api/admin/scenes/:id/hotspots
 * body: { hotspots: [...] }
 */
router.put('/admin/scenes/:id/hotspots', requireAuth, (req, res) => {
  const { hotspots } = req.body || {};
  const updated = scene.setHotspots(req.params.id, hotspots);
  if (!updated) return res.status(404).json({ ok: false, error: '场景不存在' });
  res.json({ ok: true, data: updated });
});

/**
 * DELETE /api/admin/scenes/:id - 删除场景（同时删除图片文件）
 */
router.delete('/admin/scenes/:id', requireAuth, (req, res) => {
  const removed = scene.remove(req.params.id);
  if (!removed) return res.status(404).json({ ok: false, error: '场景不存在' });
  // 删除图片文件
  if (removed.image) {
    const filename = path.basename(removed.image);
    const filePath = path.join(config.upload.serverDir, filename);
    fs.unlink(filePath, (err) => {
      if (err) console.warn('[scene] 删除图片文件失败:', filePath, err.message);
    });
  }
  res.json({ ok: true });
});

module.exports = router;