/**
 * VR 全景 - 应用配置
 * 单管理员账号：账号/密码写死在这里，简单够用
 */
const path = require('path');

const config = {
  // 服务端口
  port: process.env.PORT || 3000,

  // 管理员账号（bcrypt hash 后存储，对比明文密码）
  // 明文密码：admin123  （首次启动会自动 hash 写入 data/users.json）
  admin: {
    username: 'admin',
    // 明文密码仅用于首次启动初始化 hash，运行后以 data/users.json 为准
    initialPassword: 'admin123',
  },

  // 文件上传配置
  upload: {
    // 后端存储目录
    serverDir: path.join(__dirname, 'uploads', 'scenes'),
    // 前端对外可访问的 URL 前缀
    publicUrlPrefix: '/uploads/scenes/',
    // 单文件最大 20MB（全景图通常比较大）
    maxFileSize: 20 * 1024 * 1024,
    // 允许的文件类型
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
  },

  // 数据文件
  dataDir: path.join(__dirname, 'data'),

  // Session 配置（生产环境务必改 secret）
  session: {
    secret: process.env.SESSION_SECRET || 'vr-web-dev-secret-please-change-in-production',
    cookieMaxAge: 24 * 60 * 60 * 1000, // 24 小时
  },

  // 公开访问路径前缀
  publicPath: '/',

  // 后台管理路径前缀
  adminPath: '/admin',
};

module.exports = config;