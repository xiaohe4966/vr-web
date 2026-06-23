/**
 * VR 全景浏览器前端
 * - 从 ?id=N 或默认第一个场景开始
 * - PhotoSphere Viewer 显示等距全景图（equirectangular）
 * - 热点（hotspots）点击后跳转到其他场景
 */
(function () {
  'use strict';

  const viewerEl = document.getElementById('viewer');
  const loadingEl = document.getElementById('loading');
  const errorEl = document.getElementById('error');
  const errorMessageEl = document.getElementById('error-message');
  const topbarEl = document.getElementById('topbar');
  const sceneTitleEl = document.getElementById('scene-title');
  const selectorEl = document.getElementById('scene-selector');
  const sceneListEl = document.getElementById('scene-list');

  /** @type {Array} 全部场景缓存 */
  let allScenes = [];
  /** @type {object|null} PhotoSphere Viewer 实例 */
  let viewer = null;
  /** @type {number|null} 当前场景 ID */
  let currentSceneId = null;

  // ---------- 工具 ----------
  function showLoading() {
    loadingEl.classList.remove('hidden');
  }
  function hideLoading() {
    loadingEl.classList.add('hidden');
  }
  function showError(msg) {
    errorMessageEl.textContent = msg;
    errorEl.classList.remove('hidden');
    hideLoading();
  }
  function hideError() {
    errorEl.classList.add('hidden');
  }

  // ---------- API ----------
  async function fetchAllScenes() {
    const r = await fetch('/api/scenes');
    const j = await r.json();
    if (!j.ok) throw new Error(j.error || '获取场景失败');
    return j.data || [];
  }

  // ---------- 场景渲染 ----------
  function destroyViewer() {
    if (viewer) {
      try { viewer.destroy(); } catch (_) {}
      viewer = null;
    }
  }

  /**
   * 创建/切换场景
   */
  async function loadScene(sceneId, { resetCamera = true } = {}) {
    hideError();
    showLoading();
    destroyViewer();

    const scene = allScenes.find(s => s.id === sceneId);
    if (!scene) {
      showError('场景不存在（id=' + sceneId + '）');
      return;
    }
    if (!scene.image) {
      showError('场景没有图片');
      return;
    }

    currentSceneId = sceneId;
    sceneTitleEl.textContent = scene.name || ('场景 ' + sceneId);

    // 更新 URL 参数
    const url = new URL(window.location.href);
    url.searchParams.set('id', sceneId);
    window.history.replaceState({}, '', url);

    try {
      // 把后端的相对路径转成绝对 URL（PhotoSphere Viewer 在某些场景需要）
      const imageUrl = new URL(scene.image, window.location.origin).href;

      // 把场景热点转为 PSV 插件能识别的格式
      const hotspots = (scene.hotspots || []).map(h => ({
        id: h.id,
        yaw: h.yaw,
        pitch: h.pitch,
        // 自定义 HTML 渲染
        html: renderHotspotHtml(h.label),
        anchor: 'bottom center',
        // 点击回调
        tooltip: h.label || '跳转',
      }));

      viewer = new PhotoSphereViewer.Viewer({
        container: viewerEl,
        panorama: imageUrl,
        loadingImg: null,
        loadingTxt: '加载全景图...',
        defaultZoomLvl: 50,
        minFov: 30,
        maxFov: 90,
        navbar: [
          'zoom',
          'move',
          'fullscreen',
        ],
        plugins: [
          [PhotoSphereViewer.MarkersPlugin, {
            markers: hotspots.map(h => ({
              id: h.id,
              position: { yaw: h.yaw, pitch: h.pitch },
              tooltip: h.tooltip,
              html: h.html,
              anchor: h.anchor,
            })),
          }],
        ],
      });

      const markersPlugin = viewer.getPlugin(PhotoSphereViewer.MarkersPlugin);

      // 监听热点点击
      markersPlugin.on('select-marker', (e, marker) => {
        const hotspot = (scene.hotspots || []).find(h => h.id === marker.id);
        if (hotspot && hotspot.targetSceneId) {
          loadScene(hotspot.targetSceneId);
        }
      });

      viewer.on('ready', () => {
        hideLoading();
      });

      viewer.on('error', (e) => {
        console.error('viewer error', e);
        showError('全景图加载失败');
      });

    } catch (e) {
      console.error(e);
      showError('渲染失败: ' + e.message);
    }
  }

  function renderHotspotHtml(label) {
    const safeLabel = (label || '').replace(/[<>&"']/g, c => ({
      '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;'
    }[c]));
    return `
      <div class="psv-hotspot">
        <div class="hotspot-label">${safeLabel}</div>
        <div class="hotspot-dot">→</div>
      </div>
    `;
  }

  // ---------- 场景选择器 ----------
  function renderSceneList() {
    if (allScenes.length === 0) {
      sceneListEl.innerHTML = '<div style="color:#9ca3af;padding:24px;text-align:center;">还没有任何场景<br><br>请到 <a href="/admin/" style="color:#3b82f6;">管理后台</a> 上传</div>';
      return;
    }
    sceneListEl.innerHTML = allScenes.map(s => `
      <button class="scene-card ${s.id === currentSceneId ? 'active' : ''}" data-id="${s.id}">
        <div class="scene-card-thumb" style="background-image:url('${s.image || ''}')"></div>
        <div class="scene-card-name">${escapeHtml(s.name || ('场景 ' + s.id))}</div>
        <div class="scene-card-desc">${escapeHtml(s.description || '无描述')}</div>
      </button>
    `).join('');

    sceneListEl.querySelectorAll('.scene-card').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.id);
        selectorEl.classList.add('hidden');
        loadScene(id);
      });
    });
  }

  function escapeHtml(s) {
    return String(s).replace(/[<>&"']/g, c => ({
      '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  // ---------- 事件 ----------
  document.getElementById('btn-scenes').addEventListener('click', () => {
    renderSceneList();
    selectorEl.classList.remove('hidden');
  });

  document.getElementById('scene-selector-close').addEventListener('click', () => {
    selectorEl.classList.add('hidden');
  });

  document.getElementById('btn-reset').addEventListener('click', () => {
    if (viewer) viewer.animate({ yaw: 0, pitch: 0, zoom: 50 }, 800);
  });

  // ESC 关闭选择器
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!selectorEl.classList.contains('hidden')) {
        selectorEl.classList.add('hidden');
      }
    }
    if (e.key === 's' || e.key === 'S') {
      renderSceneList();
      selectorEl.classList.remove('hidden');
    }
    if (e.key === 'r' || e.key === 'R') {
      if (viewer) viewer.animate({ yaw: 0, pitch: 0, zoom: 50 }, 800);
    }
  });

  // 监听浏览器返回/前进
  window.addEventListener('popstate', () => {
    const id = getSceneIdFromUrl();
    if (id && id !== currentSceneId) loadScene(id);
  });

  function getSceneIdFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const id = Number(params.get('id'));
    return Number.isFinite(id) && id > 0 ? id : null;
  }

  // ---------- 初始化 ----------
  async function init() {
    try {
      allScenes = await fetchAllScenes();
    } catch (e) {
      showError('无法连接服务器: ' + e.message);
      return;
    }
    if (allScenes.length === 0) {
      showError('还没有任何场景，请到 /admin/ 后台上传全景图');
      hideLoading();
      return;
    }
    const urlId = getSceneIdFromUrl();
    const initialId = urlId && allScenes.some(s => s.id === urlId)
      ? urlId
      : allScenes[0].id;
    loadScene(initialId);
  }

  init();
})();