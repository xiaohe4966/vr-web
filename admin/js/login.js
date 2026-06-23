/**
 * 登录页逻辑
 * - 已登录 → 直接跳 scenes.html
 * - 提交 → POST /api/auth/login, 成功跳 scenes.html, 失败显示错误
 */
(function () {
  'use strict';

  const form = document.getElementById('login-form');
  const usernameInput = document.getElementById('username');
  const passwordInput = document.getElementById('password');
  const errorEl = document.getElementById('login-error');
  const submitBtn = document.getElementById('login-submit');

  function showError(msg) {
    errorEl.textContent = msg;
    errorEl.classList.remove('hidden');
  }

  function hideError() {
    errorEl.classList.add('hidden');
  }

  // 已登录就跳过登录页
  fetch('/api/auth/me', { credentials: 'same-origin' })
    .then(r => r.ok ? r.json() : null)
    .then(j => {
      if (j && j.ok && j.user) {
        window.location.replace('/admin/scenes.html');
      }
    })
    .catch(() => {});

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    hideError();
    submitBtn.disabled = true;
    submitBtn.textContent = '登录中...';
    try {
      const r = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: usernameInput.value.trim(),
          password: passwordInput.value,
        }),
      });
      const j = await r.json();
      if (j.ok) {
        window.location.replace('/admin/scenes.html');
        return;
      }
      showError(j.error || '登录失败');
    } catch (err) {
      showError('网络错误: ' + (err.message || err));
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = '登录';
    }
  });
})();
