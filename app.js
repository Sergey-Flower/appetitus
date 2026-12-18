// app.js — вся логика приложения

const STORAGE_KEY = 'sushi_data_v1';

let DATA = null;
let ROLL_SUBCATS = [];
let CATEGORIES = {};
let POPULAR = [];
let EMOJI_PRESETS = {};
let INGREDIENT_PRESETS = [];
let TAG_PRESETS = {};

let currentCat = "rolls";
let currentSub = "all";
let query = "";

const listEl = document.getElementById('list');
const searchEl = document.getElementById('search');
const subfilterEl = document.getElementById('subfilter');
const overlay = document.getElementById('overlay');
const sheet = document.getElementById('sheet');
const sheetContent = document.getElementById('sheetContent');

// ---------- Утилиты ----------
function plural(n, forms) {
  const mod10 = n % 10, mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return forms[0];
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return forms[1];
  return forms[2];
}

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  }[c]));
}

// ---------- Приветствие ----------
function setGreeting() {
  const now = new Date();
  const hours = now.getHours();
  let greet = "Добрый день";
  if (hours < 6) greet = "Доброй ночи";
  else if (hours < 12) greet = "Доброе утро";
  else if (hours < 18) greet = "Добрый день";
  else greet = "Добрый вечер";

  const days = ["воскресенье","понедельник","вторник","среда","четверг","пятница","суббота"];
  const months = ["января","февраля","марта","апреля","мая","июня","июля","августа","сентября","октября","ноября","декабря"];
  const dateStr = `${days[now.getDay()]}, ${now.getDate()} ${months[now.getMonth()]}`;

  const g = document.getElementById('greetingText');
  const d = document.getElementById('todayDate');
  if (g) g.textContent = greet;
  if (d) d.textContent = dateStr;
}

// ---------- Применение данных ----------
function applyData(json) {
  if (!json || !json.items) return false;

  DATA               = json.items;
  ROLL_SUBCATS       = json.subcats || [];
  CATEGORIES         = json.categories || {};
  POPULAR            = json.popular || [];
  EMOJI_PRESETS      = json.emoji_presets || {};
  INGREDIENT_PRESETS = json.ingredient_presets || [];
  TAG_PRESETS        = json.tag_presets || {};

  renderHome();

  const pageList = document.getElementById('page-list');
  if (pageList && pageList.classList.contains('active')) {
    renderSubfilter();
    render();
  }

  return true;
}

// ---------- Главная ----------
function renderHome() {
  const catGrid = document.getElementById('catGrid');
  catGrid.innerHTML = Object.keys(CATEGORIES).map(key => {
    const c = CATEGORIES[key];
    const count = DATA[key] ? DATA[key].length : 0;
    return `
      <button class="cat-card" data-cat="${key}">
        <span class="cat-emoji">${c.emoji}</span>
        <span class="cat-body">
          <span class="cat-name">${c.name}</span>
          <span class="cat-meta">${c.desc} · ${count} ${plural(count, ['позиция','позиции','позиций'])}</span>
        </span>
        <span class="cat-arrow">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
            <path d="m9 6 6 6-6 6"/>
          </svg>
        </span>
      </button>
    `;
  }).join('');

  catGrid.querySelectorAll('.cat-card').forEach(btn => {
    btn.addEventListener('click', () => goList(btn.dataset.cat));
  });

  const quickList = document.getElementById('quickList');
  quickList.innerHTML = POPULAR.map(p => {
    if (!DATA[p.cat]) return "";
    const item = DATA[p.cat].find(i => i.id === p.id);
    if (!item) return "";
    return `
      <div class="quick-item" data-cat="${p.cat}" data-id="${p.id}">
        <span class="quick-emoji">${item.emoji}</span>
        <span class="quick-body">
          <span class="quick-title">${esc(item.name)}</span>
          <span class="quick-meta">${esc(item.cat)} · ${esc(item.weight)}</span>
        </span>
        <span class="quick-arrow">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
            <path d="m9 6 6 6-6 6"/>
          </svg>
        </span>
      </div>
    `;
  }).join('');

  quickList.querySelectorAll('.quick-item').forEach(el => {
    el.addEventListener('click', () => openSheet(el.dataset.cat, el.dataset.id));
  });

  document.getElementById('catCount').textContent = Object.keys(CATEGORIES).length + " раздела";
}

// ---------- Навигация ----------
function goList(cat) {
  currentCat = cat;
  currentSub = "all";
  query = "";
  searchEl.value = "";
  document.getElementById('page-home').classList.remove('active');
  document.getElementById('page-list').classList.add('active');
  document.getElementById('listBrand').textContent = CATEGORIES[cat].name;
  window.scrollTo(0, 0);
  renderSubfilter();
  render();
}

function goHome() {
  document.getElementById('page-list').classList.remove('active');
  document.getElementById('page-home').classList.add('active');
  window.scrollTo(0, 0);
}

document.getElementById('backBtn').addEventListener('click', goHome);

// ---------- Подфильтр ----------
function renderSubfilter() {
  if (currentCat !== "rolls") {
    subfilterEl.innerHTML = "";
    subfilterEl.style.display = "none";
    return;
  }
  subfilterEl.style.display = "flex";

  const counts = {};
  DATA.rolls.forEach(r => {
    counts[r.sub] = (counts[r.sub] || 0) + 1;
  });

  subfilterEl.innerHTML = ROLL_SUBCATS.map(sc => {
    const cnt = sc.key === "all" ? DATA.rolls.length : (counts[sc.key] || 0);
    const active = currentSub === sc.key ? " active" : "";
    const label = sc.emoji ? `${sc.emoji} ${sc.name}` : sc.name;
    return `
      <button class="subchip${active}" data-sub="${sc.key}">
        ${label}<span class="cnt">${cnt}</span>
      </button>
    `;
  }).join('');

  subfilterEl.querySelectorAll('.subchip').forEach(chip => {
    chip.addEventListener('click', () => {
      currentSub = chip.dataset.sub;
      renderSubfilter();
      render();
      scrollSubfilterToActive();
    });
  });
}

function scrollSubfilterToActive() {
  const active = subfilterEl.querySelector('.subchip.active');
  if (!active) return;
  const target = active.offsetLeft - subfilterEl.clientWidth / 2 + active.offsetWidth / 2;
  subfilterEl.scrollTo({ left: Math.max(0, target), behavior: 'smooth' });
}

// ---------- Список ----------
function render() {
  const cat = CATEGORIES[currentCat];
  let items = (DATA[currentCat] || []).filter(i => {
    if (currentCat === "rolls" && currentSub !== "all" && i.sub !== currentSub) return false;
    if (query) {
      const q = query.toLowerCase();
      const inName = i.name.toLowerCase().includes(q);
      const inIng = (i.ingredients || []).some(([n]) => n.toLowerCase().includes(q));
      if (!inName && !inIng) return false;
    }
    return true;
  });

  document.getElementById('listSubtitle').textContent = cat.desc;
  document.getElementById('listTitleH').textContent = cat.name;
  document.getElementById('listBrand').textContent = cat.name;

  if (!items.length) {
    listEl.innerHTML = '<div class="empty">Ничего не найдено</div>';
    return;
  }

  let html = "";
  if (currentCat === "rolls" && currentSub === "all" && !query) {
    ROLL_SUBCATS.filter(sc => sc.key !== "all").forEach(sc => {
      const groupItems = items.filter(i => i.sub === sc.key);
      if (!groupItems.length) return;
      html += `<div class="group-label">${sc.emoji} ${sc.name}<span class="cnt">${groupItems.length}</span></div>`;
      groupItems.forEach((item, idx) => { html += renderCard(item, idx, currentCat); });
    });
  } else {
    items.forEach((item, idx) => { html += renderCard(item, idx, currentCat); });
  }

  listEl.innerHTML = html;

  listEl.querySelectorAll('.card').forEach(card => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('.card-actions')) return;
      openSheet(currentCat, card.dataset.id);
    });
  });

  listEl.querySelectorAll('.action-edit').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      openEditFormFor(currentCat, btn.dataset.id);
    });
  });
  listEl.querySelectorAll('.action-delete').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      confirmDelete(currentCat, btn.dataset.id);
    });
  });
}

function renderCard(item, idx, catKey) {
  const ingPreview = (item.ingredients || []).slice(0, 4).map(([n]) => n).join(' · ');
  const more = (item.ingredients || []).length > 4 ? ` · +${item.ingredients.length - 4}` : '';
  const num = String(idx + 1).padStart(2, '0');
  const tagsHtml = (item.tags || []).slice(0, 3).map(([t, cls]) =>
    `<span class="chip ${cls}">${esc(t)}</span>`
  ).join('');

  const actionsHtml = item.custom ? `
    <div class="card-actions">
      <button class="action-btn action-edit" data-id="${item.id}" type="button">✏️ Изменить</button>
      <button class="action-btn danger action-delete" data-id="${item.id}" type="button">🗑 Удалить</button>
    </div>
  ` : '';

  return `
    <div class="card" data-id="${item.id}" data-cat="${catKey}">
      <div class="card-num">${num}</div>
      <div class="card-body">
        <p class="card-title">${esc(item.name)}</p>
        <p class="card-ingredients">${esc(ingPreview)}${more}</p>
        <div class="card-tags">${tagsHtml}</div>
        ${actionsHtml}
      </div>
      <div class="card-right">
        <div class="card-emoji">${item.emoji}</div>
        <div class="card-arrow">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="m9 6 6 6-6 6"/>
          </svg>
        </div>
      </div>
    </div>
  `;
}

// ---------- Поиск ролла по имени (для сетов) ----------
function findRollByName(name) {
  if (!DATA || !DATA.rolls) return null;
  const clean = name.trim().toLowerCase();
  return DATA.rolls.find(r => r.name.trim().toLowerCase() === clean) || null;
}

// ---------- Рендер состава сета (раскрывающийся) ----------
function renderSetComposition(item) {
  let html = '<div class="combo-list">';

  (item.ingredients || []).forEach((ing, idx) => {
    const [name, qty] = ing;
    const found = findRollByName(name);
    const num = String(idx + 1).padStart(2, '0');

    if (found) {
      html += `
        <div class="combo-item">
          <button class="combo-header" type="button">
            <span class="combo-num">${num}</span>
            <span class="combo-name">${esc(name)}</span>
            <span class="combo-count">${esc(qty)}</span>
            <span class="combo-arrow">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
                <path d="m9 6 6 6-6 6"/>
              </svg>
            </span>
          </button>
          <div class="combo-body">
            <div class="combo-content">
              <div class="combo-sub-label">Ингредиенты</div>
              ${(found.ingredients || []).map(([n, v]) => `
                <div class="combo-ing">
                  <span>${esc(n)}</span>
                  <span class="g">${esc(v)}</span>
                </div>
              `).join('')}
              ${found.steps && found.steps.length ? `
                <div class="combo-sub-label">Сборка</div>
                <ol class="combo-steps">
                  ${found.steps.map(s => `<li class="combo-step">${esc(s)}</li>`).join('')}
                </ol>
              ` : ''}
            </div>
          </div>
        </div>
      `;
    } else {
      html += `
        <div class="combo-item">
          <div class="combo-header" style="cursor: default;">
            <span class="combo-num">${num}</span>
            <span class="combo-name">${esc(name)}</span>
            <span class="combo-count">${esc(qty)}</span>
          </div>
        </div>
      `;
    }
  });

  html += '</div>';
  return html;
}

// ---------- Bottom sheet ----------
function openSheet(cat, id) {
  if (!DATA[cat]) return;
  const item = DATA[cat].find(i => i.id == id);
  if (!item) return;

  let catLabel = item.cat;
  if (cat === "rolls" && item.sub) {
    const sc = ROLL_SUBCATS.find(s => s.key === item.sub);
    if (sc) catLabel = `${item.cat} · ${sc.name}`;
  }

  const tagsHtml = (item.tags || []).map(([t, cls]) => `<span class="chip ${cls}">${esc(t)}</span>`).join('');
  const naClass = (val) => val === "нет данных" ? " na" : "";
  const noteHtml = item.note ? `
    <div class="note">
      <strong>Подробности</strong>
      ${esc(item.note)}
    </div>
  ` : "";

  const isSet = item.sub === 'sets';
  const isCombo = cat === 'combo';

  let compositionHtml;
  if (isSet) {
    compositionHtml = renderSetComposition(item);
  } else if (isCombo) {
    compositionHtml = renderSetComposition(item);
  } else {
    compositionHtml = `
      <div class="ing-grid">
        ${(item.ingredients || []).map(([name, val]) => `
          <div class="ing-row">
            <span class="ing-name">${esc(name)}</span>
            <span class="ing-value">${esc(val)}</span>
          </div>
        `).join('')}
      </div>
    `;
  }

  const compositionTitle = isSet ? 'Состав сета' : (isCombo ? 'Состав комбо' : 'Состав');
  const stepsTitle = isSet ? 'Как собрать' : (isCombo ? 'Описание' : 'Порядок сборки');

  const actionsHtml = item.custom ? `
    <div class="sheet-actions">
      <button class="btn-secondary" id="sheetEditBtn" type="button" style="flex:1">✏️ Редактировать</button>
      <button class="btn-danger" id="sheetDeleteBtn" type="button" style="flex:1">🗑 Удалить</button>
    </div>
  ` : '';

  sheetContent.innerHTML = `
    <div class="hero-detail">
      <div class="hero-emoji-lg">${item.emoji}</div>
      <div class="hero-detail-text">
        <div class="hero-cat-label">${esc(catLabel)}</div>
        <h2 class="hero-detail-title">${esc(item.name)}</h2>
        <div class="hero-tags">${tagsHtml}</div>
      </div>
    </div>

    <div class="metrics">
      <div class="metric">
        <div class="metric-label">Выход</div>
        <div class="metric-value${naClass(item.weight)}">${esc(item.weight)}</div>
      </div>
      <div class="metric">
        <div class="metric-label">Порций</div>
        <div class="metric-value${naClass(item.pieces)}">${esc(item.pieces)}</div>
      </div>
    </div>

    <div class="heading">
      <span class="num">01</span>
      <h3>${compositionTitle}</h3>
      <span class="line"></span>
    </div>
    ${compositionHtml}

    ${item.steps && item.steps.length ? `
      <div class="heading">
        <span class="num">02</span>
        <h3>${stepsTitle}</h3>
        <span class="line"></span>
      </div>
      <ol class="steps-list">
        ${item.steps.map(s => `<li class="step-item">${esc(s)}</li>`).join('')}
      </ol>
    ` : ''}

    ${noteHtml}
    ${actionsHtml}
  `;

  sheetContent.querySelectorAll('.combo-item').forEach(comboItem => {
    const header = comboItem.querySelector('.combo-header');
    const body = comboItem.querySelector('.combo-body');
    if (!body) return;
    header.addEventListener('click', () => {
      comboItem.classList.toggle('open');
    });
  });

  const editBtn = document.getElementById('sheetEditBtn');
  if (editBtn) {
    editBtn.addEventListener('click', () => {
      closeSheet();
      openEditFormFor(cat, id);
    });
  }
  const delBtn = document.getElementById('sheetDeleteBtn');
  if (delBtn) {
    delBtn.addEventListener('click', () => {
      closeSheet();
      confirmDelete(cat, id);
    });
  }

  overlay.classList.add('open');
  sheet.classList.add('open');
  sheetContent.scrollTop = 0;

  sheet.style.transform = '';
  sheet.style.transition = '';
}

function closeSheet() {
  overlay.classList.remove('open');
  sheet.classList.remove('open');
  sheet.style.transform = '';
  sheet.style.transition = '';
}

overlay.addEventListener('click', closeSheet);

searchEl.addEventListener('input', e => {
  query = e.target.value;
  render();
});

// ======================================================
// СВАЙП ВНИЗ ДЛЯ ЗАКРЫТИЯ SHEET
// ======================================================
let sheetStartY = 0, sheetCurrentY = 0, sheetDragging = false;

sheet.addEventListener('touchstart', e => {
  if (sheetContent.scrollTop > 0) return;
  const rect = sheet.getBoundingClientRect();
  if (e.touches[0].clientY - rect.top > 100) return;

  sheetStartY = e.touches[0].clientY;
  sheetCurrentY = sheetStartY;
  sheetDragging = true;
  sheet.style.transition = 'none';
}, { passive: true });

sheet.addEventListener('touchmove', e => {
  if (!sheetDragging) return;
  sheetCurrentY = e.touches[0].clientY;
  const dy = Math.max(0, sheetCurrentY - sheetStartY);
  sheet.style.transform = `translateY(${dy}px)`;
  if (dy > 0) e.preventDefault();
}, { passive: false });

sheet.addEventListener('touchend', () => {
  if (!sheetDragging) return;
  sheetDragging = false;
  const dy = sheetCurrentY - sheetStartY;

  sheet.style.transition = '';
  sheet.style.transform = '';

  if (dy > 100) {
    closeSheet();
  }
  sheetStartY = sheetCurrentY = 0;
});

// ======================================================
// СВАЙП ПО СПИСКУ ДЛЯ ПЕРЕКЛЮЧЕНИЯ ПОДКАТЕГОРИЙ
// ======================================================
let swipeStartX = 0, swipeStartY = 0, swipeActive = false;

listEl.addEventListener('touchstart', e => {
  if (currentCat !== 'rolls') return;
  if (sheet.classList.contains('open')) return;
  swipeStartX = e.touches[0].clientX;
  swipeStartY = e.touches[0].clientY;
  swipeActive = false;
}, { passive: true });

listEl.addEventListener('touchmove', e => {
  if (currentCat !== 'rolls') return;
  if (swipeStartX === 0) return;
  const dx = e.touches[0].clientX - swipeStartX;
  const dy = e.touches[0].clientY - swipeStartY;

  if (!swipeActive && Math.abs(dx) > 20 && Math.abs(dx) > Math.abs(dy) * 1.5) {
    swipeActive = true;
  }
  if (swipeActive) {
    e.preventDefault();
  }
}, { passive: false });

listEl.addEventListener('touchend', e => {
  if (currentCat !== 'rolls') return;
  if (!swipeActive) {
    swipeStartX = 0;
    return;
  }

  const dx = e.changedTouches[0].clientX - swipeStartX;
  const currentIdx = ROLL_SUBCATS.findIndex(s => s.key === currentSub);

  if (Math.abs(dx) > 70) {
    if (dx < 0 && currentIdx < ROLL_SUBCATS.length - 1) {
      currentSub = ROLL_SUBCATS[currentIdx + 1].key;
    } else if (dx > 0 && currentIdx > 0) {
      currentSub = ROLL_SUBCATS[currentIdx - 1].key;
    }
    renderSubfilter();
    render();
    scrollSubfilterToActive();
  }

  swipeActive = false;
  swipeStartX = 0;
  swipeStartY = 0;
}, { passive: true });

// ======================================================
// НАСТРОЙКИ: ОБНОВЛЕНИЕ ДАННЫХ И СБРОС КЭША
// ======================================================
const settingsOverlay = document.getElementById('settingsOverlay');
const settingsModal   = document.getElementById('settingsModal');
const closeSettingsBtn = document.getElementById('closeSettingsBtn');
const updateDataBtn   = document.getElementById('updateDataBtn');
const hardResetBtn    = document.getElementById('hardResetBtn');

function openSettings() {
  if (!settingsModal) return;
  settingsOverlay.classList.add('open');
  settingsModal.classList.add('open');
}
function closeSettings() {
  if (!settingsModal) return;
  settingsOverlay.classList.remove('open');
  settingsModal.classList.remove('open');
}

document.querySelectorAll('.settings-trigger').forEach(btn => {
  btn.addEventListener('click', openSettings);
});
if (settingsOverlay) settingsOverlay.addEventListener('click', closeSettings);
if (closeSettingsBtn) closeSettingsBtn.addEventListener('click', closeSettings);

async function reloadDataFromServer() {
  const res = await fetch('api.php?t=' + Date.now(), { cache: 'no-store' });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const json = await res.json();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(json));
  applyData(json);
  return json;
}

if (updateDataBtn) {
  updateDataBtn.addEventListener('click', async () => {
    updateDataBtn.textContent = 'Обновление...';
    updateDataBtn.disabled = true;
    try {
      await reloadDataFromServer();
      updateDataBtn.textContent = '✅ Данные обновлены!';
      setTimeout(() => {
        updateDataBtn.textContent = 'Обновить данные (из сети)';
        updateDataBtn.disabled = false;
        closeSettings();
      }, 1500);
    } catch (err) {
      updateDataBtn.textContent = '❌ Ошибка: ' + err.message;
      setTimeout(() => {
        updateDataBtn.textContent = 'Обновить данные (из сети)';
        updateDataBtn.disabled = false;
      }, 2000);
    }
  });
}

if (hardResetBtn) {
  hardResetBtn.addEventListener('click', async () => {
    hardResetBtn.textContent = 'Сброс...';
    hardResetBtn.disabled = true;
    try {
      if ('serviceWorker' in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations();
        for (const registration of registrations) await registration.unregister();
      }
      if ('caches' in window) {
        const cacheNames = await caches.keys();
        for (const name of cacheNames) await caches.delete(name);
      }
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) { console.warn('Ошибка при сбросе:', e); }
    window.location.reload();
  });
}

// ======================================================
// ФОРМЫ ДОБАВЛЕНИЯ / РЕДАКТИРОВАНИЯ
// ======================================================

// --- Общий менеджер модалок ---
function openModal(overlayId, modalId) {
  document.getElementById(overlayId).classList.add('open');
  document.getElementById(modalId).classList.add('open');
}
function closeModal(overlayId, modalId) {
  document.getElementById(overlayId).classList.remove('open');
  document.getElementById(modalId).classList.remove('open');
}

// --- FAB меню ---
const fabAdd = document.getElementById('fabAdd');
const fabMenuOverlay = document.getElementById('fabMenuOverlay');
const fabMenuModal = document.getElementById('fabMenuModal');
const fabMenuCancel = document.getElementById('fabMenuCancel');

fabAdd.addEventListener('click', () => openModal('fabMenuOverlay', 'fabMenuModal'));
fabMenuOverlay.addEventListener('click', () => closeModal('fabMenuOverlay', 'fabMenuModal'));
fabMenuCancel.addEventListener('click', () => closeModal('fabMenuOverlay', 'fabMenuModal'));

fabMenuModal.querySelectorAll('.menu-item').forEach(btn => {
  btn.addEventListener('click', () => {
    const kind = btn.dataset.open;
    closeModal('fabMenuOverlay', 'fabMenuModal');
    openFormByKind(kind, null);
  });
});

// --- Заполнение datalist ингредиентов ---
function fillIngredientDatalist() {
  const dl = document.getElementById('ingredientPresets');
  if (!dl) return;
  dl.innerHTML = INGREDIENT_PRESETS.map(n => `<option value="${esc(n)}"></option>`).join('');
}

// --- Рендер эмодзи-сетки ---
function renderEmojiGrid(containerId, presetKey, hiddenInputId) {
  const cont = document.getElementById(containerId);
  const list = EMOJI_PRESETS[presetKey] || EMOJI_PRESETS.rolls || ['🍣','🔥','🧀','🍕'];
  const hidden = document.getElementById(hiddenInputId);
  const current = hidden.value || list[0];
  if (!hidden.value) hidden.value = current;

  cont.innerHTML = list.map(e => `
    <div class="emoji-cell${e === current ? ' active' : ''}" data-emoji="${e}">${e}</div>
  `).join('');

  cont.querySelectorAll('.emoji-cell').forEach(cell => {
    cell.addEventListener('click', () => {
      cont.querySelectorAll('.emoji-cell').forEach(c => c.classList.remove('active'));
      cell.classList.add('active');
      hidden.value = cell.dataset.emoji;
    });
  });
}

// --- Рендер тегов-чекбоксов ---
function renderTagsGrid(containerId, categoryKey, selectedTags) {
  const cont = document.getElementById(containerId);
  const presets = TAG_PRESETS[categoryKey] || [];
  const selected = new Set((selectedTags || []).map(([t]) => t));

  cont.innerHTML = presets.map(([name, cls]) => {
    const isActive = selected.has(name);
    return `
      <label class="tag-check ${cls}${isActive ? ' active' : ''}" data-tag="${esc(name)}" data-cls="${cls}">
        <input type="checkbox" ${isActive ? 'checked' : ''}>
        ${esc(name)}
      </label>
    `;
  }).join('');

  cont.querySelectorAll('.tag-check').forEach(el => {
    const cb = el.querySelector('input');
    el.addEventListener('click', (e) => {
      e.preventDefault();
      cb.checked = !cb.checked;
      el.classList.toggle('active', cb.checked);
    });
  });
}

function getSelectedTags(containerId) {
  const cont = document.getElementById(containerId);
  const out = [];
  cont.querySelectorAll('.tag-check').forEach(el => {
    const cb = el.querySelector('input');
    if (cb && cb.checked) out.push([el.dataset.tag, el.dataset.cls || '']);
  });
  return out;
}

// --- Список ингредиентов в форме ---
let formIngredients = [];
let formSteps = [];
let formSetRolls = {}; // { rollId: qty }

function renderIngredientsList(containerId, arr) {
  const cont = document.getElementById(containerId);
  cont.innerHTML = arr.map(([n, v], idx) => `
    <div class="ing-item">
      <span class="ing-name">${esc(n)}</span>
      <span class="ing-val">${esc(v)}</span>
      <button type="button" class="ing-remove" data-idx="${idx}">✕</button>
    </div>
  `).join('');

  cont.querySelectorAll('.ing-remove').forEach(btn => {
    btn.addEventListener('click', () => {
      arr.splice(parseInt(btn.dataset.idx), 1);
      renderIngredientsList(containerId, arr);
    });
  });
}

function renderStepsList(containerId, arr) {
  const cont = document.getElementById(containerId);
  cont.innerHTML = arr.map((s, idx) => `
    <div class="step-edit-item">
      <span class="step-text">${idx + 1}. ${esc(s)}</span>
      <button type="button" class="ing-remove" data-idx="${idx}">✕</button>
    </div>
  `).join('');

  cont.querySelectorAll('.ing-remove').forEach(btn => {
    btn.addEventListener('click', () => {
      arr.splice(parseInt(btn.dataset.idx), 1);
      renderStepsList(containerId, arr);
    });
  });
}

// --- Рендер списка выбора роллов в сете ---
function renderSetRollsList() {
  const cont = document.getElementById('setRollsList');
  const rolls = DATA.rolls || [];
  cont.innerHTML = rolls.map(r => {
    const checked = formSetRolls[r.id] ? 'checked' : '';
    const qty = formSetRolls[r.id] || '1 шт';
    return `
      <div class="combo-select-item">
        <input type="checkbox" data-id="${r.id}" ${checked}>
        <div>
          <div class="csi-name">${esc(r.name)}</div>
          <div class="csi-cat">${esc(r.sub || '')}</div>
        </div>
        <input type="text" class="csi-qty" data-id="${r.id}" value="${esc(qty)}" placeholder="1 шт">
      </div>
    `;
  }).join('');

  cont.querySelectorAll('input[type="checkbox"]').forEach(cb => {
    cb.addEventListener('change', () => {
      const id = cb.dataset.id;
      const qtyEl = cont.querySelector(`.csi-qty[data-id="${id}"]`);
      if (cb.checked) formSetRolls[id] = qtyEl.value || '1 шт';
      else delete formSetRolls[id];
    });
  });
  cont.querySelectorAll('.csi-qty').forEach(inp => {
    inp.addEventListener('input', () => {
      const id = inp.dataset.id;
      if (formSetRolls[id] !== undefined) formSetRolls[id] = inp.value;
    });
  });
}

// --- Рендер списка выбора блюд для комбо ---
function renderComboItemsList() {
  const cont = document.getElementById('comboItemsList');
  const all = [];
  ['rolls','pizza','other'].forEach(catKey => {
    (DATA[catKey] || []).forEach(it => {
      if (it.sub === 'sets') return;
      all.push({ cat: catKey, item: it });
    });
  });
  cont.innerHTML = all.map(({cat, item}) => {
    const checked = formSetRolls['combo_' + cat + '_' + item.id] ? 'checked' : '';
    return `
      <div class="combo-select-item">
        <input type="checkbox" data-key="combo_${cat}_${item.id}" ${checked}>
        <div>
          <div class="csi-name">${esc(item.name)}</div>
          <div class="csi-cat">${esc(CATEGORIES[cat]?.name || cat)}</div>
        </div>
        <input type="text" class="csi-qty" data-key="combo_${cat}_${item.id}" value="${formSetRolls['combo_' + cat + '_' + item.id] || '1 шт'}" placeholder="1 шт">
      </div>
    `;
  }).join('');

  cont.querySelectorAll('input[type="checkbox"]').forEach(cb => {
    cb.addEventListener('change', () => {
      const key = cb.dataset.key;
      const qtyEl = cont.querySelector(`.csi-qty[data-key="${key}"]`);
      if (cb.checked) formSetRolls[key] = qtyEl.value || '1 шт';
      else delete formSetRolls[key];
    });
  });
  cont.querySelectorAll('.csi-qty').forEach(inp => {
    inp.addEventListener('input', () => {
      const key = inp.dataset.key;
      if (formSetRolls[key] !== undefined) formSetRolls[key] = inp.value;
    });
  });
}

// --- Открытие формы по типу ---
let editingItem = null; // { cat, id }

function openFormByKind(kind, item) {
  editingItem = item ? { cat: kind, id: item.id } : null;

  if (kind === 'rolls') {
    openRollForm(item);
  } else if (kind === 'sets') {
    openSetForm(item);
  } else if (kind === 'pizza') {
    openPizzaForm(item);
  } else if (kind === 'other') {
    openOtherForm(item);
  } else if (kind === 'combo') {
    openComboForm(item);
  }
}

function openEditFormFor(cat, id) {
  const item = (DATA[cat] || []).find(i => i.id == id);
  if (!item) return;
  if (cat === 'rolls' && item.sub === 'sets') {
    openFormByKind('sets', item);
  } else {
    openFormByKind(cat, item);
  }
}

// --- Форма РОЛЛ ---
function openRollForm(item) {
  const isEdit = !!item;
  document.getElementById('rollModalTitle').textContent = isEdit ? 'Редактировать ролл' : 'Новый ролл';

  document.getElementById('rollName').value = item ? item.name : '';
  document.getElementById('rollSub').value = item ? (item.sub || 'simple') : 'simple';
  document.getElementById('rollWeight').value = item ? item.weight : '';
  document.getElementById('rollPieces').value = item ? item.pieces : '';
  document.getElementById('rollNote').value = item ? (item.note || '') : '';

  formIngredients = item ? JSON.parse(JSON.stringify(item.ingredients || [])) : [];
  formSteps = item ? JSON.parse(JSON.stringify(item.steps || [])) : [];

  document.getElementById('rollEmoji').value = item ? (item.emoji || '🍣') : '🍣';
  renderEmojiGrid('rollEmojiGrid', 'rolls', 'rollEmoji');

  renderTagsGrid('rollTagsGrid', 'rolls', item ? item.tags : []);
  renderIngredientsList('rollIngredientsList', formIngredients);
  renderStepsList('rollStepsList', formSteps);

  fillIngredientDatalist();

  openModal('rollOverlay', 'rollModal');
}

document.getElementById('rollAddIngBtn').addEventListener('click', () => {
  const name = document.getElementById('rollIngName').value.trim();
  const val = document.getElementById('rollIngVal').value.trim();
  if (!name) return;
  formIngredients.push([name, val || '']);
  renderIngredientsList('rollIngredientsList', formIngredients);
  document.getElementById('rollIngName').value = '';
  document.getElementById('rollIngVal').value = '';
});
document.getElementById('rollAddStepBtn').addEventListener('click', () => {
  const s = document.getElementById('rollStepInput').value.trim();
  if (!s) return;
  formSteps.push(s);
  renderStepsList('rollStepsList', formSteps);
  document.getElementById('rollStepInput').value = '';
});
document.getElementById('rollCancelBtn').addEventListener('click', () => closeModal('rollOverlay', 'rollModal'));
document.getElementById('rollOverlay').addEventListener('click', () => closeModal('rollOverlay', 'rollModal'));

document.getElementById('rollSaveBtn').addEventListener('click', async () => {
  const payload = {
    name: document.getElementById('rollName').value.trim(),
    emoji: document.getElementById('rollEmoji').value || '🍣',
    sub: document.getElementById('rollSub').value,
    cat: 'Ролл',
    weight: document.getElementById('rollWeight').value.trim() || 'нет данных',
    pieces: document.getElementById('rollPieces').value.trim() || 'нет данных',
    tags: getSelectedTags('rollTagsGrid'),
    ingredients: formIngredients,
    steps: formSteps,
    note: document.getElementById('rollNote').value.trim(),
  };
  if (!payload.name) { alert('Введите название'); return; }
  await saveItem('rolls', editingItem, payload);
  closeModal('rollOverlay', 'rollModal');
});

// --- Форма СЕТ ---
function openSetForm(item) {
  const isEdit = !!item;
  document.getElementById('setModalTitle').textContent = isEdit ? 'Редактировать сет' : 'Новый сет';

  document.getElementById('setName').value = item ? item.name : '';
  document.getElementById('setWeight').value = item ? item.weight : '';
  document.getElementById('setNote').value = item ? (item.note || '') : '';
  document.getElementById('setEmoji').value = item ? (item.emoji || '🍱') : '🍱';

  renderEmojiGrid('setEmojiGrid', 'rolls', 'setEmoji');
  renderTagsGrid('setTagsGrid', 'sets', item ? item.tags : []);

  formSetRolls = {};
  if (item && item.ingredients) {
    item.ingredients.forEach(([name, qty]) => {
      const roll = (DATA.rolls || []).find(r => r.name === name);
      if (roll) formSetRolls[roll.id] = qty;
    });
  }
  renderSetRollsList();

  openModal('setOverlay', 'setModal');
}

document.getElementById('setCancelBtn').addEventListener('click', () => closeModal('setOverlay', 'setModal'));
document.getElementById('setOverlay').addEventListener('click', () => closeModal('setOverlay', 'setModal'));

document.getElementById('setSaveBtn').addEventListener('click', async () => {
  const name = document.getElementById('setName').value.trim();
  if (!name) { alert('Введите название'); return; }

  const ingredients = [];
  Object.entries(formSetRolls).forEach(([rollId, qty]) => {
    const roll = (DATA.rolls || []).find(r => r.id == rollId);
    if (roll) ingredients.push([roll.name, qty || '1 шт']);
  });

  const payload = {
    name,
    emoji: document.getElementById('setEmoji').value || '🍱',
    sub: 'sets',
    cat: 'Сет',
    weight: document.getElementById('setWeight').value.trim() || 'нет данных',
    pieces: String(ingredients.length) + ' шт',
    tags: getSelectedTags('setTagsGrid'),
    ingredients,
    steps: ['Собрать роллы в набор.'],
    note: document.getElementById('setNote').value.trim(),
  };

  await saveItem('rolls', editingItem, payload);
  closeModal('setOverlay', 'setModal');
});

// --- Форма ПИЦЦА ---
function openPizzaForm(item) {
  const isEdit = !!item;
  document.getElementById('pizzaModalTitle').textContent = isEdit ? 'Редактировать пиццу' : 'Новая пицца';

  document.getElementById('pizzaName').value = item ? item.name : '';
  document.getElementById('pizzaWeight').value = item ? item.weight : '';
  document.getElementById('pizzaSteps').value = item ? (item.steps || []).join('\n') : '';
  document.getElementById('pizzaEmoji').value = item ? (item.emoji || '🍕') : '🍕';

  renderEmojiGrid('pizzaEmojiGrid', 'pizza', 'pizzaEmoji');
  renderTagsGrid('pizzaTagsGrid', 'pizza', item ? item.tags : []);

  formIngredients = item ? JSON.parse(JSON.stringify(item.ingredients || [])) : [];
  renderIngredientsList('pizzaIngredientsList', formIngredients);

  openModal('pizzaOverlay', 'pizzaModal');
}

document.getElementById('pizzaAddIngBtn').addEventListener('click', () => {
  const name = document.getElementById('pizzaIngName').value.trim();
  const v25 = document.getElementById('pizzaIng25').value.trim();
  const v33 = document.getElementById('pizzaIng33').value.trim();
  if (!name) return;
  formIngredients.push([name, `${v25}/${v33}`]);
  renderIngredientsList('pizzaIngredientsList', formIngredients);
  document.getElementById('pizzaIngName').value = '';
  document.getElementById('pizzaIng25').value = '';
  document.getElementById('pizzaIng33').value = '';
});
document.getElementById('pizzaCancelBtn').addEventListener('click', () => closeModal('pizzaOverlay', 'pizzaModal'));
document.getElementById('pizzaOverlay').addEventListener('click', () => closeModal('pizzaOverlay', 'pizzaModal'));

document.getElementById('pizzaSaveBtn').addEventListener('click', async () => {
  const name = document.getElementById('pizzaName').value.trim();
  if (!name) { alert('Введите название'); return; }

  const payload = {
    name,
    emoji: document.getElementById('pizzaEmoji').value || '🍕',
    sub: null,
    cat: 'Пицца',
    weight: document.getElementById('pizzaWeight').value.trim() || 'нет данных',
    pieces: '6 кус.',
    tags: getSelectedTags('pizzaTagsGrid'),
    ingredients: formIngredients,
    steps: document.getElementById('pizzaSteps').value.split('\n').map(s=>s.trim()).filter(Boolean),
    note: '',
  };

  await saveItem('pizza', editingItem, payload);
  closeModal('pizzaOverlay', 'pizzaModal');
});

// --- Форма ДРУГОЕ ---
function openOtherForm(item) {
  const isEdit = !!item;
  document.getElementById('otherModalTitle').textContent = isEdit ? 'Редактировать блюдо' : 'Новое блюдо';

  document.getElementById('otherName').value = item ? item.name : '';
  document.getElementById('otherWeight').value = item ? item.weight : '';
  document.getElementById('otherPieces').value = item ? item.pieces : '';
  document.getElementById('otherSteps').value = item ? (item.steps || []).join('\n') : '';
  document.getElementById('otherNote').value = item ? (item.note || '') : '';
  document.getElementById('otherEmoji').value = item ? (item.emoji || '🍽') : '🍽';

  renderEmojiGrid('otherEmojiGrid', 'other', 'otherEmoji');
  renderTagsGrid('otherTagsGrid', 'other', item ? item.tags : []);

  formIngredients = item ? JSON.parse(JSON.stringify(item.ingredients || [])) : [];
  renderIngredientsList('otherIngredientsList', formIngredients);

  openModal('otherOverlay', 'otherModal');
}

document.getElementById('otherAddIngBtn').addEventListener('click', () => {
  const name = document.getElementById('otherIngName').value.trim();
  const val = document.getElementById('otherIngVal').value.trim();
  if (!name) return;
  formIngredients.push([name, val || '']);
  renderIngredientsList('otherIngredientsList', formIngredients);
  document.getElementById('otherIngName').value = '';
  document.getElementById('otherIngVal').value = '';
});
document.getElementById('otherCancelBtn').addEventListener('click', () => closeModal('otherOverlay', 'otherModal'));
document.getElementById('otherOverlay').addEventListener('click', () => closeModal('otherOverlay', 'otherModal'));

document.getElementById('otherSaveBtn').addEventListener('click', async () => {
  const name = document.getElementById('otherName').value.trim();
  if (!name) { alert('Введите название'); return; }

  const payload = {
    name,
    emoji: document.getElementById('otherEmoji').value || '🍽',
    sub: null,
    cat: 'Горячее',
    weight: document.getElementById('otherWeight').value.trim() || 'нет данных',
    pieces: document.getElementById('otherPieces').value.trim() || '1 порц.',
    tags: getSelectedTags('otherTagsGrid'),
    ingredients: formIngredients,
    steps: document.getElementById('otherSteps').value.split('\n').map(s=>s.trim()).filter(Boolean),
    note: document.getElementById('otherNote').value.trim(),
  };

  await saveItem('other', editingItem, payload);
  closeModal('otherOverlay', 'otherModal');
});

// --- Форма КОМБО ---
function openComboForm(item) {
  const isEdit = !!item;
  document.getElementById('comboModalTitle').textContent = isEdit ? 'Редактировать комбо' : 'Новое комбо';

  document.getElementById('comboName').value = item ? item.name : '';
  document.getElementById('comboWeight').value = item ? item.weight : '';
  document.getElementById('comboNote').value = item ? (item.note || '') : '';
  document.getElementById('comboEmoji').value = item ? (item.emoji || '🎁') : '🎁';

  renderEmojiGrid('comboEmojiGrid', 'combo', 'comboEmoji');
  renderTagsGrid('comboTagsGrid', 'combo', item ? item.tags : []);

  formSetRolls = {};
  if (item && item.ingredients) {
    item.ingredients.forEach(([name, qty]) => {
      ['rolls','pizza','other'].forEach(catKey => {
        const it = (DATA[catKey] || []).find(x => x.name === name);
        if (it) formSetRolls['combo_' + catKey + '_' + it.id] = qty;
      });
    });
  }
  renderComboItemsList();

  openModal('comboOverlay', 'comboModal');
}

document.getElementById('comboCancelBtn').addEventListener('click', () => closeModal('comboOverlay', 'comboModal'));
document.getElementById('comboOverlay').addEventListener('click', () => closeModal('comboOverlay', 'comboModal'));

document.getElementById('comboSaveBtn').addEventListener('click', async () => {
  const name = document.getElementById('comboName').value.trim();
  if (!name) { alert('Введите название'); return; }

  const ingredients = [];
  Object.entries(formSetRolls).forEach(([key, qty]) => {
    if (!key.startsWith('combo_')) return;
    const [, catKey, itemId] = key.split('_');
    const it = (DATA[catKey] || []).find(x => x.id == itemId);
    if (it) ingredients.push([it.name, qty || '1 шт']);
  });

  const payload = {
    name,
    emoji: document.getElementById('comboEmoji').value || '🎁',
    sub: null,
    cat: 'Комбо',
    weight: document.getElementById('comboWeight').value.trim() || 'нет данных',
    pieces: String(ingredients.length) + ' шт',
    tags: getSelectedTags('comboTagsGrid'),
    ingredients,
    steps: ['Собрать блюда в набор.'],
    note: document.getElementById('comboNote').value.trim(),
  };

  await saveItem('combo', editingItem, payload);
  closeModal('comboOverlay', 'comboModal');
});

// --- Сохранение (add или update) ---
async function saveItem(catKey, editing, payload) {
  const fd = new FormData();
  if (editing && editing.id) {
    fd.append('action', 'update');
    fd.append('cat', catKey);
    fd.append('id', editing.id);
  } else {
    fd.append('action', 'add');
    fd.append('cat', catKey);
  }
  fd.append('payload', JSON.stringify(payload));

  try {
    const res = await fetch('api.php', { method: 'POST', body: fd });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || 'Ошибка');
    await reloadDataFromServer();
  } catch (err) {
    alert('Ошибка: ' + err.message);
  }
}

// --- Удаление ---
async function confirmDelete(cat, id) {
  if (!confirm('Удалить эту позицию?')) return;

  const fd = new FormData();
  fd.append('action', 'delete');
  fd.append('cat', cat);
  fd.append('id', id);

  try {
    const res = await fetch('api.php', { method: 'POST', body: fd });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || 'Ошибка');
    await reloadDataFromServer();
  } catch (err) {
    alert('Ошибка: ' + err.message);
  }
}

// ---------- Загрузка данных ----------
async function init() {
  setGreeting();

  let hasCached = false;
  try {
    const cached = localStorage.getItem(STORAGE_KEY);
    if (cached) {
      hasCached = applyData(JSON.parse(cached));
    }
  } catch (e) {
    console.warn('Не удалось прочитать локальный кэш:', e);
  }

  try {
    const res = await fetch('api.php', { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const json = await res.json();

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(json));
    } catch (e) {
      console.warn('Не удалось сохранить в localStorage:', e);
    }

    applyData(json);
    console.log('✅ Данные загружены с сервера');
  } catch (err) {
    console.warn('⚠️ Не удалось загрузить с сервера:', err.message);

    if (!hasCached) {
      document.body.innerHTML = `
        <div style="padding:60px 30px;text-align:center;font-family:-apple-system,sans-serif;color:#8c3f20;line-height:1.5">
          <div style="font-size:42px;margin-bottom:16px">📡</div>
          <div style="font-size:17px;font-weight:700;margin-bottom:8px;color:#2e2820">Нет соединения</div>
          <div style="font-size:14px;color:#93876f">Подключитесь к интернету и откройте приложение ещё раз — данные загрузятся и сохранятся для офлайна.</div>
        </div>
      `;
    }
  }
}

init();