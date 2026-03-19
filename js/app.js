'use strict';

/* ────────────────────────────────────────────
   AUTH — invite code flow for guests
   ──────────────────────────────────────────── */
const WELCOME_TEXT = `Привет, <b>%NAME%</b>!<br><br>Ты приглашён в <b>CHERNOGOLOVKA</b> на негласную лучшую тусовку этого года.<br><br>Деньги, телки, тачки, вес, синька — короче всё будет круто.<br><br>Ты пойдёшь?`;

const Auth = {
  currentUser: null, // { id, name, status, note, inviteCode, rsvp, ... }

  async init() {
    // 1. Check URL for invite code
    const params = new URLSearchParams(window.location.search);
    const urlCode = params.get('invite');
    if (urlCode) {
      const guest = await Auth._resolveCode(urlCode);
      if (guest) {
        localStorage.setItem('cg_invite', urlCode);
        window.history.replaceState({}, '', window.location.pathname);
        Auth._handleGuest(guest);
        return;
      }
    }

    // 2. Check localStorage
    const savedCode = localStorage.getItem('cg_invite');
    if (savedCode) {
      const guest = await Auth._resolveCode(savedCode);
      if (guest) {
        Auth._handleGuest(guest);
        return;
      }
      localStorage.removeItem('cg_invite');
    }

    // 3. Show login screen (manual code entry)
  },

  async _resolveCode(code) {
    if (window.FB && FB.ready) {
      try {
        return await FB.getGuestByInviteCode(code);
      } catch (e) {
        console.error('Firebase error:', e);
      }
    }
    return MOCK.guests.find(g => g.inviteCode === code) || null;
  },

  _handleGuest(guest) {
    Auth.currentUser = guest;

    if (guest.rsvp === 'no') {
      // Already declined
      Auth._showDecline();
      return;
    }

    if (guest.rsvp === 'yes') {
      // Already accepted — play intro if not seen, then app
      Auth._hideAllScreens();
      const introEl = document.getElementById('intro-screen');
      if (introEl && !sessionStorage.getItem('intro_seen')) {
        introEl.style.display = '';
        Intro._onRsvpAccept = () => Auth._enterApp(guest);
        Intro.init();
      } else {
        if (introEl) introEl.remove();
        Auth._enterApp(guest);
      }
      return;
    }

    // No rsvp yet — show welcome page
    Auth._showWelcome(guest);
  },

  _showWelcome(guest) {
    Auth._hideAllScreens();
    document.getElementById('welcome-body').innerHTML =
      WELCOME_TEXT.replace('%NAME%', guest.name);
    document.getElementById('welcome-screen').style.display = 'flex';
  },

  _showDecline() {
    Auth._hideAllScreens();
    document.getElementById('decline-screen').style.display = 'flex';
  },

  _hideAllScreens() {
    document.getElementById('login-screen').style.display = 'none';
    document.getElementById('welcome-screen').style.display = 'none';
    document.getElementById('decline-screen').style.display = 'none';
    document.getElementById('app').classList.remove('visible');
  },

  async rsvp(answer) {
    const guest = Auth.currentUser;
    if (!guest) return;

    // Save to Firestore
    if (window.FB && FB.ready && guest.id) {
      try {
        await FB.updateGuest(guest.id, { rsvp: answer });
      } catch (e) {
        console.error('RSVP save error:', e);
      }
    }
    guest.rsvp = answer;

    if (answer === 'no') {
      Auth._showDecline();
      return;
    }

    // answer === 'yes' — hype buildup → intro → app
    document.getElementById('welcome-screen').style.display = 'none';
    Auth._playHype(guest);
  },

  _playHype(guest) {
    const hype = document.getElementById('hype-screen');
    if (!hype) { Auth._launchIntro(guest); return; }

    hype.style.display = 'flex';

    // Flash immediately
    setTimeout(() => {
      hype.classList.add('flash');
    }, 100);

    // Fade out, launch intro behind
    setTimeout(() => {
      hype.classList.add('fade-out');
      Auth._launchIntro(guest);
    }, 600);

    // Remove hype
    setTimeout(() => {
      hype.remove();
    }, 1200);
  },

  _launchIntro(guest) {
    sessionStorage.removeItem('intro_seen');
    const introEl = document.getElementById('intro-screen');
    if (introEl) {
      introEl.style.display = '';
      introEl.classList.remove('fade-out');
      Intro.skipped = false;
      Intro._onRsvpAccept = () => Auth._enterApp(guest);
      Intro.init();
    } else {
      Auth._enterApp(guest);
    }
  },

  async login() {
    const code = document.getElementById('inp-invite').value.trim();
    const errEl = document.getElementById('login-error');
    errEl.textContent = '';

    if (!code) { errEl.textContent = 'введи код приглашения'; return; }

    const guest = await Auth._resolveCode(code);
    if (!guest) {
      errEl.textContent = 'неверный код';
      return;
    }

    localStorage.setItem('cg_invite', code);
    Auth._handleGuest(guest);
  },

  logout() {
    Auth.currentUser = null;
    localStorage.removeItem('cg_invite');
    Auth._hideAllScreens();
    document.getElementById('login-screen').style.display = 'flex';
    document.getElementById('login-screen').classList.add('ready');
    document.getElementById('inp-invite').value = '';
  },

  _enterApp(guest) {
    Auth._hideAllScreens();
    document.getElementById('app').classList.add('visible');
    UI.renderProfile(guest);
    Data.init();

    if (window.FB && FB.ready && guest.id) {
      FB.touchLastSeen(guest.id);
    }
  }
};

/* ────────────────────────────────────────────
   UI
   ──────────────────────────────────────────── */
const UI = {
  currentFilter: 'all',

  navigate(id, el) {
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    document.getElementById('section-' + id).classList.add('active');
    if (el) el.classList.add('active');
  },

  renderProfile(user) {
    document.getElementById('profile-name').textContent  = user.name;
    document.getElementById('profile-email').textContent = '';

    const avatarEl = document.getElementById('profile-avatar');
    avatarEl.innerHTML = `<img src="assets/pfps/${user.status}.jpg" alt="${user.status}">`;

    const badge = document.getElementById('status-badge');
    badge.className = 'status-badge s-' + user.status;
    badge.innerHTML = `<span class="dot"></span><span>${user.status.toUpperCase()}</span>`;
  },

  toast(msg, ms = 2500) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    setTimeout(() => el.classList.remove('show'), ms);
  },

  getDrinkIcon(type) {
    const map = {
      beer: Icons.beer,
      bottle: Icons.bottle,
      shot: Icons.shot,
      wine: Icons.wine,
      cocktail: Icons.cocktail,
      water: Icons.water,
      energy: Icons.energy,
    };
    return map[type] || Icons.bottle;
  }
};

/* ────────────────────────────────────────────
   DATA
   ──────────────────────────────────────────── */
const Data = {
  selectedDrinks: [],
  _guestsCache: [],
  _myOrders: [],

  async init() {
    Data._renderDrinks();
    Data._renderTasks();
    await Data._loadGuests();
    await Data._loadMyOrders();
    Data._renderVIP();
    Data._renderInvite();
    Data._renderInfo();
  },

  /* GUESTS — Firestore with fallback */
  async _loadGuests() {
    try {
      if (window.FB && FB.ready) {
        Data._guestsCache = await FB.getGuests();
      } else {
        Data._guestsCache = MOCK.guests;
      }
    } catch (e) {
      console.error('Failed to load guests:', e);
      Data._guestsCache = MOCK.guests;
    }
    Data._renderGuests(Data._guestsCache);
  },

  _renderGuests(list) {
    document.getElementById('guests-tbody').innerHTML = list.map((g, i) => `
      <tr>
        <td style="color:var(--ink-soft);font-size:11px;">${i + 1}</td>
        <td><b>${g.name}</b></td>
        <td><span class="gs ${g.status}">${g.status.toUpperCase()}</span></td>
        <td class="guest-note">${g.note || '\u2014'}</td>
      </tr>`).join('');
  },

  filterGuests(q) {
    const lq = q.toLowerCase();
    Data._renderGuests(Data._guestsCache.filter(g =>
      g.name.toLowerCase().includes(lq) || (g.note || '').toLowerCase().includes(lq)
    ));
  },

  /* DRINKS */
  _renderDrinks(filter) {
    filter = filter || 'all';
    const drinks = filter === 'all'
      ? MOCK.drinks
      : MOCK.drinks.filter(d => d.type === filter);

    document.getElementById('drink-grid').innerHTML = drinks.map(d => {
      const sel = Data.selectedDrinks.includes(d.id);
      return `
      <div class="drink-item${sel ? ' selected' : ''}" id="d${d.id}" onclick="Data.toggleDrink(${d.id})">
        <span class="chk">${Icons.check}</span>
        <span class="drink-icon">${UI.getDrinkIcon(d.type)}</span>
        <div class="drink-name">${d.name}</div>
        <div class="drink-price">${d.price}</div>
        <div class="drink-desc">${d.desc}</div>
      </div>`;
    }).join('');
  },

  filterDrinks(type, el) {
    document.querySelectorAll('.drink-filter').forEach(f => f.classList.remove('active'));
    el.classList.add('active');
    UI.currentFilter = type;
    Data._renderDrinks(type);
  },

  toggleDrink(id) {
    const idx = Data.selectedDrinks.indexOf(id);
    if (idx >= 0) {
      Data.selectedDrinks.splice(idx, 1);
    } else {
      Data.selectedDrinks.push(id);
    }
    Data._renderDrinks(UI.currentFilter);
  },

  async orderSelected() {
    if (!Data.selectedDrinks.length) { UI.toast('выбери напитки'); return; }
    const items = Data.selectedDrinks.map(id => {
      const d = MOCK.drinks.find(x => x.id === id);
      return d ? d.name : '???';
    });

    await Data._submitOrder(items.join(', '));
    Data.selectedDrinks = [];
    Data._renderDrinks(UI.currentFilter);
  },

  async orderCustom() {
    const inp = document.getElementById('custom-order');
    const text = inp.value.trim();
    if (!text) { UI.toast('напиши что хочешь заказать'); return; }
    await Data._submitOrder(text);
    inp.value = '';
  },

  async _submitOrder(text) {
    const order = {
      guestId: Auth.currentUser.id,
      guestName: Auth.currentUser.name,
      text: text,
    };

    if (window.FB && FB.ready) {
      try {
        await FB.addOrder(order);
      } catch (e) {
        UI.toast('ошибка: ' + e.message);
        return;
      }
    }

    UI.toast('заказ принят!');
    await Data._loadMyOrders();
  },

  async _loadMyOrders() {
    if (!window.FB || !FB.ready || !Auth.currentUser) return;
    try {
      const all = await FB.getOrders();
      Data._myOrders = all.filter(o => o.guestId === Auth.currentUser.id);
    } catch (e) {
      Data._myOrders = [];
    }
    Data._renderMyOrders();
  },

  _renderMyOrders() {
    const el = document.getElementById('my-orders');
    if (!el) return;
    if (!Data._myOrders.length) {
      el.innerHTML = '';
      return;
    }
    el.innerHTML = `
      <div class="my-orders-title">ТВОИ ЗАКАЗЫ</div>
      ${Data._myOrders.map(o => `
        <div class="my-order-item">
          <span>${o.text}</span>
        </div>`).join('')}`;
  },

  /* TASKS — still mock */
  _renderTasks() {
    const tasks = MOCK.tasks.filter(t => t.status !== 'done');
    const done  = MOCK.tasks.filter(t => t.status === 'done');

    let html = '';
    if (tasks.length) {
      html += tasks.map(t => `
        <div class="task-card">
          <span class="tbadge ${t.status}">${t.status.toUpperCase()}</span>
          <div>
            <div class="task-title">${t.title}</div>
            ${t.desc ? `<div class="task-desc">${t.desc}</div>` : ''}
          </div>
          <button class="btn-done" onclick="Data.completeTask(${t.id})">${Icons.check} done</button>
        </div>`).join('');
    } else {
      html += '<div style="color:var(--ink-soft);font-size:12px;padding:8px;">Заданий нет</div>';
    }

    if (done.length) {
      html += `<div style="margin-top:8px;font-family:var(--font-px);font-size:14px;color:var(--ink-soft);letter-spacing:1px;">ВЫПОЛНЕНО (${done.length})</div>`;
      html += done.map(t => `
        <div class="task-card" style="opacity:.5;">
          <span class="tbadge done">DONE</span>
          <div>
            <div class="task-title">${t.title}</div>
          </div>
        </div>`).join('');
    }

    document.getElementById('tasks-list').innerHTML = html;
  },

  completeTask(id) {
    const t = MOCK.tasks.find(t => t.id === id);
    if (t) { t.status = 'done'; Data._renderTasks(); UI.toast('задание выполнено'); }
  },

  /* VIP */
  _renderVIP() {
    const user = Auth.currentUser;
    const container = document.getElementById('vip-tiers');
    container.innerHTML = STATUS_ORDER.map(key => {
      const s = STATUSES[key];
      const isCurrent = user.status === key;
      return `
        <div class="tier-card tc-${key}${isCurrent ? ' current' : ''}">
          <div class="tier-avatar"><img src="assets/pfps/${key}.jpg" alt="${key}"></div>
          <span class="tier-name gs ${key}">${s.label}</span>
          <div class="tier-price">скоро</div>
          <div class="tier-perks">${s.desc}</div>
        </div>`;
    }).join('');
  },

  /* INVITE — guest can invite others */
  _renderInvite() {
    const user = Auth.currentUser;
    const remaining = (user.inviteLimit || 0) - (user.inviteCount || 0);
    const inviteUrl = window.location.origin + window.location.pathname + '?invite=' + (user.inviteCode || '');

    const container = document.getElementById('invite-section');
    if (!container) return;

    if (remaining <= 0) {
      container.innerHTML = `
        <div style="color:var(--ink-soft);font-size:12px;">У тебя не осталось приглашений</div>`;
      return;
    }

    container.innerHTML = `
      <div class="invite-card">
        <div class="invite-info">
          <span style="color:var(--ink-soft);font-size:11px;">ТВОЯ ССЫЛКА-ПРИГЛАШЕНИЕ</span>
          <div class="invite-link" id="invite-link">${inviteUrl}</div>
        </div>
        <button class="btn-order" onclick="Data.copyInviteLink()" style="font-size:14px;padding:6px 14px;">КОПИРОВАТЬ</button>
      </div>
      <div style="margin-top:8px;display:flex;gap:8px;align-items:flex-end;">
        <div style="flex:1;">
          <label class="field-label">ИМЯ ГОСТЯ</label>
          <input class="field-input" type="text" id="invite-name" placeholder="Имя нового гостя" style="margin:0;">
        </div>
        <button class="btn-order" onclick="Data.sendInvite()" style="font-size:14px;padding:8px 14px;">ПРИГЛАСИТЬ</button>
      </div>
      <div style="margin-top:6px;font-size:11px;color:var(--ink-soft);">Осталось приглашений: ${remaining}</div>`;
  },

  _renderInfo() {
    const el = document.getElementById('info-content');
    if (!el) return;
    const user = Auth.currentUser;
    el.innerHTML = `<div class="info-text">${WELCOME_TEXT.replace('%NAME%', user.name)}</div>`;
  },

  copyInviteLink() {
    const link = document.getElementById('invite-link').textContent;
    navigator.clipboard.writeText(link).then(() => {
      UI.toast('ссылка скопирована');
    }).catch(() => {
      UI.toast('не удалось скопировать');
    });
  },

  async sendInvite() {
    const name = document.getElementById('invite-name').value.trim();
    if (!name) { UI.toast('введи имя гостя'); return; }

    if (!window.FB || !FB.ready) { UI.toast('нет соединения'); return; }

    try {
      const newGuest = await FB.createGuestInvite(Auth.currentUser.id, name);
      // Update local user data
      Auth.currentUser.inviteCount = (Auth.currentUser.inviteCount || 0) + 1;
      Data._renderInvite();
      await Data._loadGuests();

      const link = window.location.origin + window.location.pathname + '?invite=' + newGuest.inviteCode;
      navigator.clipboard.writeText(link).catch(() => {});
      UI.toast('приглашение создано, ссылка скопирована');
      const inp = document.getElementById('invite-name');
      if (inp) inp.value = '';
    } catch (e) {
      if (e.message === 'invite limit reached') {
        UI.toast('лимит приглашений исчерпан');
      } else {
        UI.toast('ошибка: ' + e.message);
      }
    }
  }
};

/* ────────────────────────────────────────────
   BOOTSTRAP
   ──────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', async () => {
  document.getElementById('inp-invite').addEventListener('keydown', e => {
    if (e.key === 'Enter') Auth.login();
  });

  await Auth.init();

  // If no guest was resolved, show login
  if (!Auth.currentUser) {
    const introEl = document.getElementById('intro-screen');
    if (introEl) introEl.remove();
    document.getElementById('login-screen').style.display = 'flex';
    document.getElementById('login-screen').classList.add('ready');
  }
});
