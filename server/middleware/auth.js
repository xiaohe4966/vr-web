/**
 * 登录校验中间件
 * 校验失败时区分 JSON API 请求和 HTML 页面请求
 * - API 请求：返回 401 JSON
 * - HTML 页面请求：重定向到登录页
 */
function requireAuth(req, res, next) {
  if (req.session && req.session.userId) {
    return next();
  }
  // 判断是否为 API 请求（/api 前缀）
  if (req.path.startsWith('/api/')) {
    return res.status(401).json({ ok: false, error: '未登录或会话已过期' });
  }
  // 页面请求 → 重定向到登录页
  return res.redirect('/admin/login.html');
}

module.exports = { requireAuth };