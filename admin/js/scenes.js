/**
 * 场景管理主页面
 * - 鉴权检查: 未登录 → 跳 login.html
 * - 场景列表 CRUD (走 /api/admin/scenes)
 * - 上传/编辑模态框: 走 multipart/form-data
 */
(function () {
  'use strict';

  // ---------- 状态 ----------
  let scenes = [];
  let pendingFile = null;   // 选中的待上传文件
  let editingId = null;     // null = 新建, number = 编辑

  // ---------- DOM ----------
  const gridEl = document.getElementById('scene-grid');
  const emptyEl = document.getElementById('empty-state');
  const countEl = document.getElementById('scene-count');
  const adminUsernameEl = document.getElementById('admin-username');
  const modalEl = document.getElementById('scene-modal');
  const modalTitleEl = document.getElementById('modal-title');
  const sceneForm = document.getElementById('scene-form');
  const sceneIdInput = document.getElementById('scene-id');
  const nameInput = document.getElementById('scene-name');
  const descInput = document.getElementById('scene-description');
  const fileInput = document.getElementById('scene-image');
  const uploadArea = document.getElementById('upload-area');
  const previewEl = document.getElementById('upload-preview');
  const filenameEl = document.getElementById('upload-filename');
  const uploadErrorEl = document.getElementById('upload-error');
  const imageRequiredMarker = document.getElementById('image-required-marker');
  const imageHintEl = document.getElementById('image-hint');
  const saveBtn = document.getElementById('btn-save');
  const loadingOverlay = document.getElementById('loading-overlay');

  // ---------- 工具 ----------
  function toast(msg, type) {
    type = type || 'info';
    const el = document.createElement('div');
    el.className = 'toast ' + type;
    el.textContent = msg;
    document.getElementById('toast-container').appendChild(el);
    setTimeout(() => el.remove(), 3000);
  }

  function showLoading(on) {
    loadingOverlay.classList.toggle('hidden', !on);
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDate(iso) {
    if (!iso) return '-';
    try {
      const d = new Date(iso);
      const pad = n => String(n).padStart(2, '0');
      return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    } catch (_) { return iso; }
  }

  // ---------- API ----------
  async function apiMe() {
    const r = await fetch('/api/auth/me', { credentials: 'same-origin' });
    if (r.status === 401) { window.location.replace('/admin/login.html'); return null; }
    return r.json();
  }

  async function apiList() {
    const r = await fetch('/api/scenes', { credentials: 'same-origin' });
    const j = await r.json();
    if (!j.ok) throw new Error(j.error || '加载失败');
    return j.data || [];
  }

  async function apiCreate(formData) {
    const r = await fetch('/api/admin/scenes', {
      method: 'POST',
      credentials: 'same-origin',
      body: formData,
    });
    const j = await r.json();
    if (!j.ok) throw new Error(j.error || '创建失败');
    return j.data;
  }

  async function apiUpdate(id, body) {
    const r = await fetch('/api/admin/scenes/' + id, {
      method: 'PUT',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const j = await r.json();
    if (!j.ok) throw new Error(j.error || '更新失败');
    return j.data;
  }

  async function apiDelete(id) {
    const r = await fetch('/api/admin/scenes/' + id, {
      method: 'DELETE',
      credentials: 'same-origin',
    });
    const j = await r.json();
    if (!j.ok) throw new Error(j.error || '删除失败');
  }

  async function apiLogout() {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
  }

  // ---------- 渲染 ----------
  function renderGrid() {
    countEl.textContent = scenes.length ? ('共 ' + scenes.length + ' 个场景') : '';
    if (!scenes.length) {
      gridEl.innerHTML = '';
      emptyEl.classList.remove('hidden');
      return;
    }
    emptyEl.classList.add('hidden');
    gridEl.innerHTML = scenes.map(s => {
      const thumb = s.image
        ? '<div class="scene-thumb" style="background-image:url(\'' + escapeHtml(s.image) + '\')"></div>'
        : '<div class="scene-thumb scene-thumb-empty">无图片</div>';
      return ''
        + '<div class="scene-card" data-id="' + s.id + '">'
        +   thumb
        +   '<div class="scene-info">'
        +     '<h3>' + escapeHtml(s.name || ('场景 ' + s.id)) + '</h3>'
        +     '<p>' + escapeHtml(s.description || '暂无描述') + '</p>'
        +   '</div>'
        +   '<div class="scene-meta">ID: ' + s.id + ' · ' + formatDate(s.updatedAt) + '</div>'
        +   '<div class="scene-actions">'
        +     '<a class="btn-secondary btn-sm" style="text-align:center;text-decoration:none;line-height:1.5;" href="/?id=' + s.id + '" target="_blank">前台预览</a>'
        +     '<button class="btn-secondary btn-sm" data-action="edit">编辑</button>'
        +     '<button class="btn-danger btn-sm" data-action="delete">删除</button>'
        +   '</div>'
        + '</div>';
    }).join('');
  }

  // ---------- 模态框 ----------
  function openModal(scene) {
    editingId = scene ? scene.id : null;
    pendingFile = null;
    sceneIdInput.value = scene ? scene.id : '';
    nameInput.value = scene ? (scene.name || '') : '';
    descInput.value = scene ? (scene.description || '') : '';
    fileInput.value = '';
    previewEl.classList.add('hidden');
    previewEl.src = '';
    filenameEl.classList.add('hidden');
    uploadErrorEl.classList.add('hidden');
    uploadErrorEl.textContent = '';

    if (scene) {
      modalTitleEl.textContent = '编辑场景 #' + scene.id;
      // 编辑时图片可选, 显示当前图片预览
      if (scene.image) {
        previewEl.src = scene.image;
        previewEl.classList.remove('hidden');
        filenameEl.textContent = '当前图片: ' + scene.image + (pendingFile ? '' : ' (上传新文件将替换)');
        filenameEl.classList.remove('hidden');
      }
      imageRequiredMarker.classList.add('hidden');
      imageHintEl.classList.remove('hidden');
      fileInput.removeAttribute('required');
    } else {
      modalTitleEl.textContent = '上传新场景';
      imageRequiredMarker.classList.remove('hidden');
      imageHintEl.classList.add('hidden');
      fileInput.setAttribute('required', 'required');
    }
    modalEl.classList.remove('hidden');
    setTimeout(() => nameInput.focus(), 50);
  }

  function closeModal() {
    modalEl.classList.add('hidden');
    editingId = null;
    pendingFile = null;
  }

  // ---------- 上传文件处理 ----------
  function setFile(file) {
    if (!file) { pendingFile = null; return; }
    if (!/^image\/(jpeg|png|webp)$/i.test(file.type)) {
      uploadErrorEl.textContent = '仅支持 jpg / png / webp 格式';
      uploadErrorEl.classList.remove('hidden');
      pendingFile = null;
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      uploadErrorEl.textContent = '文件超过 50MB';
      uploadErrorEl.classList.remove('hidden');
      pendingFile = null;
      return;
    }
    uploadErrorEl.classList.add('hidden');
    pendingFile = file;
    filenameEl.textContent = file.name + ' (' + (file.size / 1024 / 1024).toFixed(2) + ' MB)';
    filenameEl.classList.remove('hidden');

    const reader = new FileReader();
    reader.onload = e => {
      previewEl.src = e.target.result;
      previewEl.classList.remove('hidden');
    };
    reader.readAsDataURL(file);
  }

  uploadArea.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', e => setFile(e.target.files[0]));
  ['dragenter', 'dragover'].forEach(ev => {
    uploadArea.addEventListener(ev, e => { e.preventDefault(); uploadArea.classList.add('dragover'); });
  });
  ['dragleave', 'drop'].forEach(ev => {
    uploadArea.addEventListener(ev, e => { e.preventDefault(); uploadArea.classList.remove('dragover'); });
  });
  uploadArea.addEventListener('drop', e => {
    const f = e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) setFile(f);
  });

  document.getElementById('modal-close').addEventListener('click', closeModal);
  document.getElementById('btn-cancel').addEventListener('click', closeModal);
  modalEl.addEventListener('click', e => { if (e.target === modalEl) closeModal(); });

  // ---------- 表单提交 ----------
  sceneForm.addEventListener('submit', async e => {
    e.preventDefault();
    saveBtn.disabled = true;
    saveBtn.textContent = '保存中...';
    try {
      if (editingId == null) {
        // 新建 — 必传图片
        if (!pendingFile) throw new Error('请选择全景图');
        const fd = new FormData();
        fd.append('name', nameInput.value.trim());
        fd.append('description', descInput.value.trim());
        fd.append('image', pendingFile);
        const created = await apiCreate(fd);
        scenes.push(created);
        renderGrid();
        toast('上传成功', 'success');
        closeModal();
      } else {
        // 编辑 — 只更新 name/description (后端 PUT 不接图片)
        const updated = await apiUpdate(editingId, {
          name: nameInput.value.trim(),
          description: descInput.value.trim(),
        });
        const idx = scenes.findIndex(s => s.id === editingId);
        if (idx >= 0) scenes[idx] = Object.assign({}, scenes[idx], updated);
        renderGrid();
        toast('保存成功', 'success');
        closeModal();
      }
    } catch (err) {
      toast(err.message || '保存失败', 'error');
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = '保存';
    }
  });

  // ---------- 卡片按钮委托 ----------
  gridEl.addEventListener('click', async e => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const card = btn.closest('.scene-card');
    if (!card) return;
    const id = Number(card.dataset.id);
    const scene = scenes.find(s => s.id === id);
    if (!scene) return;

    if (btn.dataset.action === 'edit') {
      openModal(scene);
    } else if (btn.dataset.action === 'delete') {
      if (!confirm('确定要删除场景「' + (scene.name || ('#' + id)) + '」吗？\n\n此操作会同时删除图片文件, 不可恢复。')) return;
      try {
        showLoading(true);
        await apiDelete(id);
        scenes = scenes.filter(s => s.id !== id);
        renderGrid();
        toast('已删除', 'success');
      } catch (err) {
        toast(err.message || '删除失败', 'error');
      } finally {
        showLoading(false);
      }
    }
  });

  // ---------- 顶部按钮 ----------
  document.getElementById('btn-new-scene').addEventListener('click', () => openModal(null));
  document.getElementById('btn-logout').addEventListener('click', async () => {
    try { await apiLogout(); } catch (_) {}
    window.location.replace('/admin/login.html');
  });

  // ESC 关闭模态框
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !modalEl.classList.contains('hidden')) closeModal();
  });

  // ---------- 启动 ----------
  (async function init() {
    const me = await apiMe();
    if (!me) return;
    adminUsernameEl.textContent = me.user ? me.user.username : 'admin';
    try {
      showLoading(true);
      scenes = await apiList();
      renderGrid();
    } catch (err) {
      toast(err.message || '加载失败', 'error');
    } finally {
      showLoading(false);
    }
  })();
})();
