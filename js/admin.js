'use strict';

/* ────────────────────────────────────────────
   ADMIN AUTH — Firebase email/password
   ──────────────────────────────────────────── */
const AdminAuth = {
  currentUser: null,

  async login() {
    const email = document.getElementById('inp-email').value.trim();
    const pass  = document.getElementById('inp-pass').value;
    const errEl = document.getElementById('login-error');
    errEl.textContent = '';

    if (!email || !pass) { errEl.textContent = 'заполни все поля'; return; }

    console.log('[AdminAuth] login attempt:', email, 'FB available:', !!(window.FB && FB.ready));

    if (window.FB && FB.ready) {
      try {
        const cred = await FB.signInAdmin(email, pass);
        AdminAuth.currentUser = { email: cred.user.email, uid: cred.user.uid };
        AdminAuth._onLogin();
      } catch (e) {
        console.error('[AdminAuth]', e.code, e.message);
        if (e.code === 'auth/invalid-credential' || e.code === 'auth/wrong-password' || e.code === 'auth/user-not-found') {
          errEl.textContent = 'неверный логин или пароль';
        } else if (e.code === 'auth/too-many-requests') {
          errEl.textContent = 'слишком много попыток, подожди';
        } else {
          errEl.textContent = e.code + ': ' + e.message;
        }
      }
    } else {
      // Fallback to mock
      const u = MOCK.users[email];
      if (!u || u.password !== pass || u.role !== 'admin') {
        errEl.textContent = 'неверный логин или пароль';
        return;
      }
      AdminAuth.currentUser = { email, name: u.name };
      AdminAuth._onLogin();
    }
  },

  async logout() {
    if (window.FB && FB.ready) {
      await FB.signOutAdmin().catch(() => {});
    }
    AdminAuth.currentUser = null;
    document.getElementById('admin-app').classList.remove('visible');
    document.getElementById('login-screen').style.display = 'flex';
    document.getElementById('inp-pass').value = '';
  },

  _onLogin() {
    document.getElementById('login-screen').style.display = 'none';
    document.getElementById('admin-app').classList.add('visible');
    Admin.init();
  }
};

/* ────────────────────────────────────────────
   ADMIN PANEL
   ──────────────────────────────────────────── */
const Admin = {
  _guestsCache: [],

  async init() {
    await Admin.loadGuests();
    await Admin.loadOrders();
    Admin.renderStats();
    Admin.renderDrinks();
    Admin.renderTasks();
  },

  navigate(id, el) {
    document.querySelectorAll('.admin-section').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.admin-nav-item').forEach(n => n.classList.remove('active'));
    document.getElementById('admin-' + id).classList.add('active');
    if (el) el.classList.add('active');
  },

  toast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    setTimeout(() => el.classList.remove('show'), 2500);
  },

  /* ── GUESTS — Firestore ── */
  async loadGuests() {
    try {
      if (window.FB && FB.ready) {
        Admin._guestsCache = await FB.getGuests();
      } else {
        Admin._guestsCache = MOCK.guests;
      }
    } catch (e) {
      console.error('Failed to load guests:', e);
      Admin._guestsCache = MOCK.guests;
    }
    Admin.renderGuests();
  },

  renderGuests() {
    const list = Admin._guestsCache;
    document.getElementById('admin-guests-tbody').innerHTML = list.map(g => {
      const invitedByName = g.invitedBy
        ? (list.find(x => x.id === g.invitedBy) || {}).name || g.invitedBy
        : '\u2014';
      return `
      <tr>
        <td style="font-size:10px;color:var(--ink-muted);" title="${g.id}">${(g.id || '').substring(0, 6)}</td>
        <td><b>${g.name}</b></td>
        <td style="text-align:center;"><span class="rsvp-badge rsvp-${g.rsvp || 'none'}">${g.rsvp === 'yes' ? 'ДА' : g.rsvp === 'no' ? 'НЕТ' : '\u2014'}</span></td>
        <td><span class="gs ${g.status}">${g.status.toUpperCase()}</span></td>
        <td><code style="font-size:11px;color:var(--accent);">${g.inviteCode || '\u2014'}</code></td>
        <td style="font-size:11px;">${invitedByName}</td>
        <td style="text-align:center;">${g.inviteCount || 0}</td>
        <td style="text-align:center;"><input type="number" class="admin-table-input" value="${g.inviteLimit || 0}" min="0" max="99" onchange="Admin.changeInviteLimit('${g.id}', this.value)"></td>
        <td style="font-size:11px;">${g.note || '\u2014'}</td>
        <td>
          <select class="admin-table-select" onchange="Admin.changeStatus('${g.id}', this.value)">
            ${STATUS_ORDER.map(s => `<option value="${s}"${g.status === s ? ' selected' : ''}>${s.toUpperCase()}</option>`).join('')}
          </select>
        </td>
        <td class="actions">
          <button class="btn-admin-copy" onclick="Admin.copyInviteLink('${g.inviteCode || ''}')" title="Копировать ссылку">${Icons.copy}</button>
          <button class="btn-admin-danger" onclick="Admin.removeGuest('${g.id}')">${Icons.trash}</button>
        </td>
      </tr>`;
    }).join('');
  },

  async addGuest() {
    const name   = document.getElementById('guest-name').value.trim();
    const status = document.getElementById('guest-status').value;
    const note   = document.getElementById('guest-note').value.trim();
    const limitVal = parseInt(document.getElementById('guest-invite-limit').value);
    const limit  = isNaN(limitVal) ? 3 : limitVal;

    if (!name) { Admin.toast('введи имя'); return; }

    if (window.FB && FB.ready) {
      try {
        await FB.addGuest({ name, status, note, inviteLimit: limit });
        await Admin.loadGuests();
        Admin.renderStats();
      } catch (e) {
        Admin.toast('ошибка: ' + e.message);
        return;
      }
    } else {
      const id = Date.now().toString();
      MOCK.guests.push({ id, name, status, note, inviteCode: 'mock', invitedBy: null, inviteCount: 0, inviteLimit: limit });
      Admin._guestsCache = MOCK.guests;
      Admin.renderGuests();
      Admin.renderStats();
    }

    document.getElementById('guest-name').value = '';
    document.getElementById('guest-note').value = '';
    Admin.toast('гость добавлен');
  },

  async removeGuest(docId) {
    if (window.FB && FB.ready) {
      try {
        await FB.deleteGuest(docId);
        await Admin.loadGuests();
        Admin.renderStats();
      } catch (e) {
        Admin.toast('ошибка: ' + e.message);
      }
    } else {
      MOCK.guests = MOCK.guests.filter(g => g.id !== docId);
      Admin._guestsCache = MOCK.guests;
      Admin.renderGuests();
      Admin.renderStats();
    }
    Admin.toast('гость удален');
  },

  async changeStatus(docId, status) {
    if (window.FB && FB.ready) {
      try {
        await FB.updateGuest(docId, { status });
        await Admin.loadGuests();
      } catch (e) {
        Admin.toast('ошибка: ' + e.message);
      }
    } else {
      const g = MOCK.guests.find(g => g.id === docId);
      if (g) g.status = status;
      Admin.renderGuests();
    }
  },

  async changeInviteLimit(docId, value) {
    const limit = parseInt(value) || 0;
    if (window.FB && FB.ready) {
      try {
        await FB.updateGuest(docId, { inviteLimit: limit });
      } catch (e) {
        Admin.toast('ошибка: ' + e.message);
      }
    } else {
      const g = MOCK.guests.find(g => g.id === docId);
      if (g) g.inviteLimit = limit;
    }
  },

  copyInviteLink(code) {
    if (!code) { Admin.toast('нет кода'); return; }
    const base = window.location.origin + window.location.pathname.replace('admin.html', 'index.html');
    const link = base + '?invite=' + code;
    navigator.clipboard.writeText(link).then(() => {
      Admin.toast('ссылка скопирована');
    }).catch(() => {
      // Fallback: prompt
      prompt('Скопируй ссылку:', link);
    });
  },

  /* ── STATS ── */
  renderStats() {
    document.getElementById('stat-guests').textContent = Admin._guestsCache.length;
    document.getElementById('stat-drinks').textContent = MOCK.drinks.length;
    document.getElementById('stat-tasks').textContent  = MOCK.tasks.filter(t => t.status !== 'done').length;
    document.getElementById('stat-orders').textContent = Admin._ordersCache.length;
  },

  /* ── DRINKS — still mock ── */
  renderDrinks() {
    document.getElementById('admin-drinks-tbody').innerHTML = MOCK.drinks.map(d => `
      <tr>
        <td>${d.id}</td>
        <td><b>${d.name}</b></td>
        <td>${d.type}</td>
        <td>${d.price}</td>
        <td>${d.desc}</td>
        <td class="actions">
          <button class="btn-admin-danger" onclick="Admin.removeDrink(${d.id})">${Icons.trash}</button>
        </td>
      </tr>`).join('');
  },

  addDrink() {
    const name  = document.getElementById('drink-name').value.trim();
    const type  = document.getElementById('drink-type').value;
    const price = document.getElementById('drink-price').value.trim();
    const desc  = document.getElementById('drink-desc').value.trim();

    if (!name || !price) { Admin.toast('заполни название и цену'); return; }

    const id = Math.max(0, ...MOCK.drinks.map(d => d.id)) + 1;
    MOCK.drinks.push({ id, name, type, price, desc });
    Admin.renderDrinks();
    Admin.renderStats();

    document.getElementById('drink-name').value = '';
    document.getElementById('drink-price').value = '';
    document.getElementById('drink-desc').value = '';
    Admin.toast('напиток добавлен');
  },

  removeDrink(id) {
    MOCK.drinks = MOCK.drinks.filter(d => d.id !== id);
    Admin.renderDrinks();
    Admin.renderStats();
    Admin.toast('напиток удален');
  },

  /* ── TASKS — still mock ── */
  renderTasks() {
    document.getElementById('admin-tasks-tbody').innerHTML = MOCK.tasks.map(t => `
      <tr>
        <td>${t.id}</td>
        <td><b>${t.title}</b></td>
        <td>${t.desc || '\u2014'}</td>
        <td><span class="tbadge ${t.status}">${t.status.toUpperCase()}</span></td>
        <td class="actions">
          <button class="btn-admin-danger" onclick="Admin.removeTask(${t.id})">${Icons.trash}</button>
        </td>
      </tr>`).join('');
  },

  addTask() {
    const title = document.getElementById('task-title').value.trim();
    const desc  = document.getElementById('task-desc').value.trim();
    const prio  = document.getElementById('task-priority').value;

    if (!title) { Admin.toast('введи название задания'); return; }

    const id = Math.max(0, ...MOCK.tasks.map(t => t.id)) + 1;
    MOCK.tasks.push({ id, title, desc, status: prio });
    Admin.renderTasks();
    Admin.renderStats();

    document.getElementById('task-title').value = '';
    document.getElementById('task-desc').value = '';
    Admin.toast('задание создано');
  },

  removeTask(id) {
    MOCK.tasks = MOCK.tasks.filter(t => t.id !== id);
    Admin.renderTasks();
    Admin.renderStats();
    Admin.toast('задание удалено');
  },

  /* ── ORDERS — Firestore ── */
  _ordersCache: [],

  async loadOrders() {
    try {
      if (window.FB && FB.ready) {
        Admin._ordersCache = await FB.getOrders();
      } else {
        Admin._ordersCache = [];
      }
    } catch (e) {
      console.error('Failed to load orders:', e);
      Admin._ordersCache = [];
    }
    Admin.renderOrders();
  },

  renderOrders() {
    const el = document.getElementById('orders-log');
    if (!Admin._ordersCache.length) {
      el.innerHTML = '<div style="color:var(--ink-soft);font-size:12px;padding:12px;">Заказов пока нет</div>';
      return;
    }
    el.innerHTML = Admin._ordersCache.map(o => {
      const time = o.createdAt && o.createdAt.toDate
        ? o.createdAt.toDate().toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
        : '';
      return `
      <div class="order-entry">
        <div class="order-entry-main">
          <b>${o.guestName || 'Гость'}</b>
          <span class="order-text">${o.text}</span>
        </div>
        <div class="order-entry-meta">
          <span class="order-time">${time}</span>
          <button class="btn-admin-danger" onclick="Admin.removeOrder('${o.id}')">${Icons.trash}</button>
        </div>
      </div>`;
    }).join('');
  },

  async removeOrder(docId) {
    if (window.FB && FB.ready) {
      try {
        await FB.deleteOrder(docId);
        await Admin.loadOrders();
        Admin.renderStats();
      } catch (e) {
        Admin.toast('ошибка: ' + e.message);
      }
    }
    Admin.toast('заказ удален');
  }
};

/* ────────────────────────────────────────────
   BOOTSTRAP
   ──────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('inp-pass').addEventListener('keydown', e => {
    if (e.key === 'Enter') AdminAuth.login();
  });
  document.getElementById('inp-email').addEventListener('keydown', e => {
    if (e.key === 'Enter') document.getElementById('inp-pass').focus();
  });

  // Auto-login if session persists
  if (window.FB && FB.ready) {
    FB.onAuthChanged(user => {
      if (user && !AdminAuth.currentUser) {
        AdminAuth.currentUser = { email: user.email, uid: user.uid };
        AdminAuth._onLogin();
      }
    });
  }
});
