<?php
// index.php — точка входа, отдаёт HTML
?>
<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<meta name="theme-color" content="#ebe2d2">
<meta name="description" content="Рецептуры роллов, пиццы и горячего — всегда под рукой">
<title>Раскладки · Кухня</title>

<!-- PWA -->
<link rel="manifest" href="manifest.json">
<link rel="icon" type="image/svg+xml" href="icon.svg">
<link rel="apple-touch-icon" href="icon-192.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="apple-mobile-web-app-title" content="Раскладки">

<link rel="stylesheet" href="style.css?v=5">
</head>
<body>

<!-- ============ PAGE: HOME ============ -->
<div class="page active" id="page-home">
  <div class="wrap">
    <header>
      <div class="header-top">
        <div class="brand">Кухня · смена</div>
        <button class="icon-btn settings-trigger" aria-label="Настройки">⚙</button>
      </div>
    </header>

    <div class="greeting">
      <p class="greet-day" id="todayDate">Сегодня</p>
      <h1 class="greet-name" id="greetingText">Добрый день</h1>
    </div>

    <div class="hero">
      <div class="hero-content">
        <span class="hero-tag">Всё в одном месте</span>
        <h2 class="hero-title">Рецептуры<br>под рукой</h2>
        <p class="hero-desc">Состав, порядок сборки и подробности</p>
      </div>
      <div class="hero-art" aria-hidden="true">
        <svg viewBox="0 0 220 150" xmlns="http://www.w3.org/2000/svg">
          <circle cx="55" cy="100" r="42" fill="#f0d9c9" opacity="0.9"/>
          <circle cx="170" cy="55" r="38" fill="#e5e0c3" opacity="0.85"/>
          <ellipse cx="110" cy="95" rx="62" ry="18" fill="none" stroke="#2e2820" stroke-width="1.1" opacity="0.5"/>
          <ellipse cx="110" cy="93" rx="52" ry="13" fill="none" stroke="#2e2820" stroke-width="0.6" opacity="0.3"/>
          <circle cx="88" cy="88" r="10" fill="#faf4e8" stroke="#2e2820" stroke-width="1.1" opacity="0.9"/>
          <circle cx="88" cy="88" r="3.5" fill="#b8562e"/>
          <circle cx="112" cy="84" r="10" fill="#faf4e8" stroke="#2e2820" stroke-width="1.1" opacity="0.9"/>
          <circle cx="112" cy="84" r="3.5" fill="#7a7038"/>
          <circle cx="136" cy="88" r="10" fill="#faf4e8" stroke="#2e2820" stroke-width="1.1" opacity="0.9"/>
          <circle cx="136" cy="88" r="3.5" fill="#b8562e"/>
          <line x1="40" y1="25" x2="72" y2="72" stroke="#2e2820" stroke-width="1.4" stroke-linecap="round" opacity="0.45"/>
          <line x1="48" y1="22" x2="78" y2="70" stroke="#2e2820" stroke-width="1.4" stroke-linecap="round" opacity="0.45"/>
          <circle cx="185" cy="115" r="3.5" fill="#b8562e" opacity="0.75"/>
          <circle cx="200" cy="100" r="2" fill="#7a7038" opacity="0.7"/>
          <circle cx="25" cy="40" r="2.5" fill="#b8562e" opacity="0.5"/>
        </svg>
      </div>
    </div>

    <div class="section-label">
      <h2>Категории</h2>
      <span id="catCount">4 раздела</span>
    </div>
    <div class="cat-grid" id="catGrid"></div>

    <div class="section-label" style="margin-top: 4px;">
      <h2>Популярное</h2>
      <span>топ 4</span>
    </div>
    <div class="quick-list" id="quickList"></div>
  </div>
</div>

<!-- ============ PAGE: LIST ============ -->
<div class="page" id="page-list">
  <div class="wrap">
    <header class="list-header">
      <button class="icon-btn" id="backBtn" aria-label="Назад">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <path d="m15 18-6-6 6-6"/>
        </svg>
      </button>
      <div class="brand" id="listBrand">Раздел</div>
      <button class="icon-btn settings-trigger" aria-label="Настройки">⚙</button>
    </header>

    <div class="greeting">
      <p class="greet-day" id="listSubtitle">Всего позиций</p>
      <h1 class="greet-name" id="listTitleH">Роллы</h1>
    </div>

    <div class="search">
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
        <circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>
      </svg>
      <input type="text" id="search" placeholder="Найти по названию или ингредиенту…">
    </div>

    <div class="subfilter" id="subfilter"></div>

    <div class="list" id="list"></div>
  </div>
</div>

<!-- Bottom sheet -->
<div class="overlay" id="overlay"></div>
<div class="sheet" id="sheet">
  <div class="sheet-handle"></div>
  <div class="sheet-scroll" id="sheetContent"></div>
</div>

<!-- Модальное окно настроек -->
<div class="modal-overlay" id="settingsOverlay"></div>
<div class="modal" id="settingsModal">
  <h3>Настройки</h3>
  <p class="modal-desc">Управление данными и кэшем</p>
  <button class="btn-primary" id="updateDataBtn">Обновить данные (из сети)</button>
  <button class="btn-danger" id="hardResetBtn">Сбросить кэш и обновить</button>
  <button class="btn-secondary" id="closeSettingsBtn">Закрыть</button>
</div>

<!-- FAB: выбор категории для добавления -->
<button class="fab" id="fabAdd" aria-label="Добавить позицию">
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 5v14M5 12h14"/>
  </svg>
</button>

<div class="modal-overlay" id="fabMenuOverlay"></div>
<div class="modal modal-menu" id="fabMenuModal">
  <h3>Что добавить?</h3>
  <button class="menu-item" data-open="rolls">🍣 Ролл</button>
  <button class="menu-item" data-open="sets">🍱 Сет</button>
  <button class="menu-item" data-open="pizza">🍕 Пиццу</button>
  <button class="menu-item" data-open="other">🍽 Другое</button>
  <button class="menu-item" data-open="combo">🎁 Комбо</button>
  <button class="btn-secondary" id="fabMenuCancel" type="button">Отмена</button>
</div>

<!-- ============ МОДАЛЬНОЕ ОКНО: РОЛЛ ============ -->
<div class="modal-overlay" id="rollOverlay"></div>
<div class="modal modal-add" id="rollModal">
  <h3 id="rollModalTitle">Новый ролл</h3>

  <label class="form-label">Название</label>
  <input type="text" id="rollName" class="form-input" placeholder="Филадельфия Люкс">

  <label class="form-label">Подкатегория</label>
  <select id="rollSub" class="form-input">
    <option value="opalennye">Опалённые</option>
    <option value="zapechennye">Запечённые</option>
    <option value="hot">Горячие (в кляре)</option>
    <option value="simple" selected>Простые</option>
    <option value="onigiri">Онигири</option>
    <option value="tortilla">Тортилья</option>
  </select>

  <label class="form-label">Эмодзи</label>
  <div class="emoji-grid" id="rollEmojiGrid"></div>
  <input type="hidden" id="rollEmoji" value="🍣">

  <label class="form-label">Выход</label>
  <input type="text" id="rollWeight" class="form-input" placeholder="нет данных">

  <label class="form-label">Порций</label>
  <input type="text" id="rollPieces" class="form-input" placeholder="10 шт">

  <label class="form-label">Ингредиенты</label>
  <div id="rollIngredientsList" class="ingredients-list"></div>
  <div class="ing-add-row">
    <input type="text" id="rollIngName" class="form-input" placeholder="Название" list="ingredientPresets">
    <input type="text" id="rollIngVal" class="form-input" placeholder="140 г">
    <button type="button" class="btn-small" id="rollAddIngBtn">+</button>
  </div>
  <datalist id="ingredientPresets"></datalist>

  <label class="form-label">Теги</label>
  <div class="tags-grid" id="rollTagsGrid"></div>

  <label class="form-label">Шаги сборки</label>
  <div id="rollStepsList" class="steps-edit-list"></div>
  <div class="ing-add-row">
    <input type="text" id="rollStepInput" class="form-input" placeholder="Сформировать ролл.">
    <button type="button" class="btn-small" id="rollAddStepBtn">+</button>
  </div>

  <label class="form-label">Примечание</label>
  <input type="text" id="rollNote" class="form-input" placeholder="Необязательно">

  <div class="modal-actions">
    <button class="btn-secondary" id="rollCancelBtn" type="button">Отмена</button>
    <button class="btn-primary" id="rollSaveBtn" type="button">Сохранить</button>
  </div>
</div>

<!-- ============ МОДАЛЬНОЕ ОКНО: СЕТ ============ -->
<div class="modal-overlay" id="setOverlay"></div>
<div class="modal modal-add" id="setModal">
  <h3 id="setModalTitle">Новый сет</h3>

  <label class="form-label">Название</label>
  <input type="text" id="setName" class="form-input" placeholder="Сет Мой">

  <label class="form-label">Эмодзи</label>
  <div class="emoji-grid" id="setEmojiGrid"></div>
  <input type="hidden" id="setEmoji" value="🍱">

  <label class="form-label">Выход (граммы)</label>
  <input type="text" id="setWeight" class="form-input" placeholder="1200 г">

  <label class="form-label">Теги (только для сетов)</label>
  <div class="tags-grid" id="setTagsGrid"></div>

  <label class="form-label">Состав сета (выбери роллы)</label>
  <div class="combo-select-list" id="setRollsList"></div>

  <label class="form-label">Примечание</label>
  <input type="text" id="setNote" class="form-input" placeholder="Необязательно">

  <div class="modal-actions">
    <button class="btn-secondary" id="setCancelBtn" type="button">Отмена</button>
    <button class="btn-primary" id="setSaveBtn" type="button">Сохранить</button>
  </div>
</div>

<!-- ============ МОДАЛЬНОЕ ОКНО: ПИЦЦА ============ -->
<div class="modal-overlay" id="pizzaOverlay"></div>
<div class="modal modal-add" id="pizzaModal">
  <h3 id="pizzaModalTitle">Новая пицца</h3>

  <label class="form-label">Название</label>
  <input type="text" id="pizzaName" class="form-input" placeholder="Карбонара">

  <label class="form-label">Эмодзи</label>
  <div class="emoji-grid" id="pizzaEmojiGrid"></div>
  <input type="hidden" id="pizzaEmoji" value="🍕">

  <label class="form-label">Выход (25см / 33см)</label>
  <input type="text" id="pizzaWeight" class="form-input" placeholder="25см: 300-400гр, 33см: 500-600гр">

  <label class="form-label">Теги</label>
  <div class="tags-grid" id="pizzaTagsGrid"></div>

  <label class="form-label">Ингредиенты (вес для 25/33 см)</label>
  <div id="pizzaIngredientsList" class="ingredients-list"></div>
  <div class="ing-add-row pizza-ing-row">
    <input type="text" id="pizzaIngName" class="form-input" placeholder="Название" list="ingredientPresets">
    <input type="text" id="pizzaIng25" class="form-input" placeholder="25см (г)">
    <input type="text" id="pizzaIng33" class="form-input" placeholder="33см (г)">
    <button type="button" class="btn-small" id="pizzaAddIngBtn">+</button>
  </div>

  <label class="form-label">Описание приготовления</label>
  <textarea id="pizzaSteps" class="form-input" rows="3" placeholder="Особенности приготовления..."></textarea>

  <div class="modal-actions">
    <button class="btn-secondary" id="pizzaCancelBtn" type="button">Отмена</button>
    <button class="btn-primary" id="pizzaSaveBtn" type="button">Сохранить</button>
  </div>
</div>

<!-- ============ МОДАЛЬНОЕ ОКНО: ДРУГОЕ ============ -->
<div class="modal-overlay" id="otherOverlay"></div>
<div class="modal modal-add" id="otherModal">
  <h3 id="otherModalTitle">Новое блюдо</h3>

  <label class="form-label">Название</label>
  <input type="text" id="otherName" class="form-input" placeholder="Цезарь с курицей">

  <label class="form-label">Эмодзи</label>
  <div class="emoji-grid" id="otherEmojiGrid"></div>
  <input type="hidden" id="otherEmoji" value="🍽">

  <label class="form-label">Выход</label>
  <input type="text" id="otherWeight" class="form-input" placeholder="220 г">

  <label class="form-label">Порций</label>
  <input type="text" id="otherPieces" class="form-input" placeholder="1 порц.">

  <label class="form-label">Теги</label>
  <div class="tags-grid" id="otherTagsGrid"></div>

  <label class="form-label">Ингредиенты</label>
  <div id="otherIngredientsList" class="ingredients-list"></div>
  <div class="ing-add-row">
    <input type="text" id="otherIngName" class="form-input" placeholder="Название" list="ingredientPresets">
    <input type="text" id="otherIngVal" class="form-input" placeholder="80 г">
    <button type="button" class="btn-small" id="otherAddIngBtn">+</button>
  </div>

  <label class="form-label">Описание приготовления</label>
  <textarea id="otherSteps" class="form-input" rows="3" placeholder="Приготовление..."></textarea>

  <label class="form-label">Примечание</label>
  <input type="text" id="otherNote" class="form-input" placeholder="Необязательно">

  <div class="modal-actions">
    <button class="btn-secondary" id="otherCancelBtn" type="button">Отмена</button>
    <button class="btn-primary" id="otherSaveBtn" type="button">Сохранить</button>
  </div>
</div>

<!-- ============ МОДАЛЬНОЕ ОКНО: КОМБО ============ -->
<div class="modal-overlay" id="comboOverlay"></div>
<div class="modal modal-add" id="comboModal">
  <h3 id="comboModalTitle">Новое комбо</h3>

  <label class="form-label">Название</label>
  <input type="text" id="comboName" class="form-input" placeholder="Комбо для двоих">

  <label class="form-label">Эмодзи</label>
  <div class="emoji-grid" id="comboEmojiGrid"></div>
  <input type="hidden" id="comboEmoji" value="🎁">

  <label class="form-label">Выход</label>
  <input type="text" id="comboWeight" class="form-input" placeholder="нет данных">

  <label class="form-label">Теги</label>
  <div class="tags-grid" id="comboTagsGrid"></div>

  <label class="form-label">Состав комбо</label>
  <div class="combo-select-list" id="comboItemsList"></div>

  <label class="form-label">Примечание</label>
  <input type="text" id="comboNote" class="form-input" placeholder="Необязательно">

  <div class="modal-actions">
    <button class="btn-secondary" id="comboCancelBtn" type="button">Отмена</button>
    <button class="btn-primary" id="comboSaveBtn" type="button">Сохранить</button>
  </div>
</div>

<script src="app.js?v=5"></script>
<script>
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js?v=5')
        .then(reg => console.log('✅ Service Worker зарегистрирован:', reg.scope))
        .catch(err => console.error('❌ Service Worker не установлен:', err));
    });
  }
</script>
</body>
</html>