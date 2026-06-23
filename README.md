# VR 全景图浏览系统

一个轻量的 VR 全景照片管理 + 浏览器浏览系统。后台上传 360° 等距柱状全景图（equirectangular, 2:1 比例），前台用 [PhotoSphereViewer](https://photo-sphere-viewer.js.org/) 渲染，支持多场景热点跳转。

## 特性

- **360° 全景浏览**：基于 WebGL/Three.js，鼠标拖拽、滚轮缩放、陀螺仪/触控
- **多场景导航**：在场景中放置热点，点击跳转到其他场景
- **管理后台**：登录、上传、编辑、删除场景；场景列表 + 缩略图预览
- **零数据库**：场景数据存 JSON 文件，全景图存本地 `uploads/scenes/`
- **轻依赖**：仅 Express + multer + express-session + bcryptjs，前端库全部 vendor 化

## 快速开始

```bash
# 1. 安装依赖
npm install

# 2. 启动服务
npm start

# 3. 浏览器访问
#    前台浏览页: http://localhost:3000/
#    管理后台:   http://localhost:3000/admin/login.html
```

默认账号: `admin` / `admin123`（首次启动自动初始化，密码可在 `server/config.js` 修改）

## 项目结构

```
vr-web/
├── server/                  # Node.js 后端
│   ├── app.js               # 入口
│   ├── config.js            # 配置（端口、上传限制、admin 账号）
│   ├── scene.js             # 场景数据 CRUD
│   ├── user.js              # 用户管理 (bcrypt)
│   ├── data.js              # JSON 文件读写
│   ├── data/                # 运行时数据（gitignore）
│   ├── uploads/scenes/      # 上传的全景图（gitignore）
│   ├── middleware/auth.js   # 登录校验
│   └── routes/
│       ├── auth.js          # /api/auth/* 登录登出
│       └── scenes.js        # /api/scenes/* 公开 / /api/admin/scenes/* 后台
├── public/                  # 前台浏览页
│   ├── index.html
│   ├── css/style.css
│   ├── js/viewer.js         # PSV 集成、热点跳转
│   └── vendor/              # photo-sphere-viewer、three、uevent、markers
└── admin/                   # 后台管理 UI
    ├── login.html
    ├── scenes.html
    ├── css/admin.css
    └── js/{login,scenes}.js
```

## API

### 公开

| Method | Path | 说明 |
|---|---|---|
| `GET`  | `/api/scenes` | 获取所有场景（含 hotspots） |
| `GET`  | `/api/scenes/:id` | 获取单个场景 |
| `GET`  | `/uploads/scenes/:file` | 访问全景图（公开） |

### 后台（需登录 session）

| Method | Path | 说明 |
|---|---|---|
| `POST`   | `/api/auth/login`        | 登录，返回 session cookie |
| `POST`   | `/api/auth/logout`       | 登出 |
| `GET`    | `/api/auth/me`           | 当前登录用户 |
| `POST`   | `/api/admin/scenes`      | 上传新场景（multipart/form-data, field: `image`） |
| `PUT`    | `/api/admin/scenes/:id`  | 修改名称/描述 |
| `PUT`    | `/api/admin/scenes/:id/hotspots` | 替换热点列表 |
| `DELETE` | `/api/admin/scenes/:id`  | 删除场景 + 图片文件 |

## 全景图要求

- **格式**: jpg / png / webp，最大 50MB
- **比例**: 2:1（equirectangular 标准比例，例如 4096×2048 / 8192×4096）
- **拍摄**:
  - 推荐 [Insta360 X3/X4](https://www.insta360.com/) 等双鱼眼 360° 相机（机内自动拼接）
  - 或单反 + 8-15mm 鱼眼 + PTGui/Hugin 软件拼接
  - 也可用手机全景模式快速测试

## 已知坑

- 浏览器 vendor 库（photo-sphere-viewer 4.8.1）的 MarkersPlugin 加载时会**覆盖** `window.PhotoSphereViewer`，已通过 `index.html` 内的 Object.assign 备份恢复机制处理
- `vendor/uevent.js` 必须是 jsdelivr 上的 `uevent@2/browser.min.js`（曾经是 59 字节的占位符错误文件）

## License

MIT
