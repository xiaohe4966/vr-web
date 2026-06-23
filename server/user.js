/**
 * 用户数据模型 - 单管理员
 */
const bcrypt = require('bcryptjs');
const data = require('./data');

const USERS_FILE = 'users.json';

/**
 * 初始化管理员账号（首次启动）
 */
function initAdmin(initialUsername, initialPassword) {
  const users = data.readJson(USERS_FILE);
  if (users.length === 0) {
    const hash = bcrypt.hashSync(initialPassword, 10);
    data.writeJson(USERS_FILE, [{
      id: 1,
      username: initialUsername,
      passwordHash: hash,
      createdAt: new Date().toISOString(),
    }]);
    console.log(`[user] 已初始化管理员账号: ${initialUsername}`);
  }
}

/**
 * 验证登录
 */
function verify(username, password) {
  const users = data.readJson(USERS_FILE);
  const user = users.find(u => u.username === username);
  if (!user) return null;
  if (!bcrypt.compareSync(password, user.passwordHash)) return null;
  return { id: user.id, username: user.username };
}

module.exports = { initAdmin, verify };