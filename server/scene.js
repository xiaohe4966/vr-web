/**
 * 场景数据模型
 *
 * 场景数据结构：
 * {
 *   id: number,
 *   name: string,           // 场景名称（中文/英文均可）
 *   description: string,    // 场景描述
 *   image: string,          // 图片相对 URL（/uploads/scenes/xxx.jpg）
 *   hotspots: [             // 跳转热点（场景之间的导航）
 *     {
 *       id: string,
 *       targetSceneId: number,  // 跳转到哪个场景
 *       yaw: number,            // 水平角度（弧度）0-2π
 *       pitch: number,          // 垂直角度（弧度）-π/2 ~ π/2
 *       label: string,          // 热点显示的文字
 *     }
 *   ],
 *   createdAt: ISO string,
 *   updatedAt: ISO string,
 * }
 */
const data = require('./data');

const SCENES_FILE = 'scenes.json';

/**
 * 获取所有场景（公开 API 可用，只返回必要字段）
 */
function listAll() {
  return data.readJson(SCENES_FILE).sort((a, b) => a.id - b.id);
}

/**
 * 获取单个场景
 */
function getById(id) {
  return listAll().find(s => s.id === Number(id)) || null;
}

/**
 * 创建场景（上传图片时）
 */
function create({ name, description, imageUrl }) {
  const scenes = listAll();
  const nextId = scenes.length === 0 ? 1 : Math.max(...scenes.map(s => s.id)) + 1;
  const now = new Date().toISOString();
  const scene = {
    id: nextId,
    name: name || `场景 ${nextId}`,
    description: description || '',
    image: imageUrl,
    hotspots: [],
    createdAt: now,
    updatedAt: now,
  };
  scenes.push(scene);
  data.writeJson(SCENES_FILE, scenes);
  return scene;
}

/**
 * 更新场景元数据（名称/描述）
 */
function update(id, { name, description }) {
  const scenes = listAll();
  const idx = scenes.findIndex(s => s.id === Number(id));
  if (idx === -1) return null;
  if (name !== undefined) scenes[idx].name = name;
  if (description !== undefined) scenes[idx].description = description;
  scenes[idx].updatedAt = new Date().toISOString();
  data.writeJson(SCENES_FILE, scenes);
  return scenes[idx];
}

/**
 * 删除场景（包括其图片文件）
 */
function remove(id) {
  const scenes = listAll();
  const idx = scenes.findIndex(s => s.id === Number(id));
  if (idx === -1) return null;
  const [removed] = scenes.splice(idx, 1);
  data.writeJson(SCENES_FILE, scenes);
  return removed;
}

/**
 * 替换整个 hotspots 数组（编辑热点时）
 */
function setHotspots(id, hotspots) {
  const scenes = listAll();
  const idx = scenes.findIndex(s => s.id === Number(id));
  if (idx === -1) return null;
  scenes[idx].hotspots = Array.isArray(hotspots) ? hotspots : [];
  scenes[idx].updatedAt = new Date().toISOString();
  data.writeJson(SCENES_FILE, scenes);
  return scenes[idx];
}

module.exports = { listAll, getById, create, update, remove, setHotspots };