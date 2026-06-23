/**
 * 数据存储工具 - 极简 JSON 文件存储
 * 适合中小规模 VR 场景（几百个以内），无需引入数据库
 */
const fs = require('fs');
const path = require('path');
const config = require('./config');

/**
 * 确保数据文件存在，不存在则用初始数据创建
 */
function ensureFile(filename, initialData) {
  const filePath = path.join(config.dataDir, filename);
  if (!fs.existsSync(config.dataDir)) {
    fs.mkdirSync(config.dataDir, { recursive: true });
  }
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify(initialData, null, 2), 'utf-8');
    console.log(`[data] 已初始化数据文件: ${filename}`);
  }
  return filePath;
}

/**
 * 读取 JSON 文件
 */
function readJson(filename) {
  const filePath = ensureFile(filename, []);
  const content = fs.readFileSync(filePath, 'utf-8');
  try {
    return JSON.parse(content);
  } catch (e) {
    console.error(`[data] 解析 ${filename} 失败，返回空数组:`, e.message);
    return [];
  }
}

/**
 * 写入 JSON 文件（原子写入：先写临时文件再 rename，避免写入中断损坏）
 */
function writeJson(filename, data) {
  const filePath = ensureFile(filename, []);
  const tmpPath = filePath + '.tmp';
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpPath, filePath);
  return data;
}

module.exports = {
  ensureFile,
  readJson,
  writeJson,
};