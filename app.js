(function () {
  'use strict';

  const D = window.LagmanichData;
  const S = window.LagmanichStore;
  const MENU_DATA = window.GastroMenuData || {};
  const view = document.getElementById('view');
  const modalRoot = document.getElementById('modal-root');
  const toastRoot = document.getElementById('toast-root');

  let state = S.loadState();
  let currentPage = getPageFromHash();
  let weekOffset = 0;
  let selectedDate = S.dateKey();
  let activeFilter = 'all';
  let activeModal = null;
  let scheduleContext = null;
  let gastroItemContext = null;
  let mainItemContext = null;
  let orderDetailId = null;
  let suppressStockToast = false;
  let lastStockSignature = stockSignature(state);
  let banquetQuantities = { ...(state.banquetCart || {}) };
  let banquetActiveFilter = 'all';
  let gastroActiveSlot = 'breakfast';
  let gastroMenuDay = 'Понедельник';
  let gastroMenuCategory = 'Основное';
  let editingCartKey = null;
  let editingMenuDishId = null;
  let editingBanquetDishId = null;
  let menuScrollHandler = null;
  let filterScrollLockUntil = 0;

  const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  const MONTHS_NOMINATIVE = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
  const WEEKDAYS_SHORT = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
  const WEEKDAYS_FULL = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'];
  const STATUS_LABELS = { new: 'Новый', cooking: 'Готовится', ready: 'Готов', done: 'Выдан', cancelled: 'Отменён' };
  const TYPE_LABELS = { breakfast: 'Завтрак', lunch: 'Обед' };
  const TYPE_WINDOWS = { breakfast: { start: '09:00', end: '11:00' }, lunch: { start: '11:00', end: '17:00' } };
  const MENU_DAYS = Object.keys(MENU_DATA);
  const MENU_CATEGORIES = MENU_DAYS.length ? Object.keys(MENU_DATA[MENU_DAYS[0]]) : [];

  function mainMenuImage(category) {
    if (category === 'Манты') return 'assets/food/manti.svg';
    if (category === 'Салаты') return 'assets/food/salad.svg';
    if (category === 'Фирменные блюда') return 'assets/food/plov.svg';
    if (category === 'Супы' || category === 'Лапша на бульоне') return 'assets/food/lagman.svg';
    return 'assets/food/lagman.svg';
  }

  function gastroMenuImage(category) {
    if (category === 'Гарнир') return 'assets/food/plov.svg';
    if (category === 'Салат') return 'assets/food/salad.svg';
    if (category === 'Завтрак') return 'assets/food/breakfast.svg';
    return 'assets/food/lagman.svg';
  }

  const FALLBACK_IMAGE = 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">
      <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#2b2117"/><stop offset="1" stop-color="#11100d"/></linearGradient></defs>
      <rect width="600" height="600" fill="url(#g)"/>
      <circle cx="300" cy="270" r="118" fill="none" stroke="#c8a35f" stroke-width="10"/>
      <circle cx="300" cy="270" r="77" fill="none" stroke="#c8a35f" stroke-width="3" opacity=".6"/>
      <path d="M130 270h50M420 270h50" stroke="#c8a35f" stroke-width="7" stroke-linecap="round"/>
      <text x="300" y="458" fill="#c8a35f" font-family="Georgia,serif" font-size="34" letter-spacing="5" text-anchor="middle">ЛАГМАНЫЧ</text>
    </svg>`);
  window.__lagmanichFallback = FALLBACK_IMAGE;

  function getPageFromHash() {
    const page = (window.location.hash || '#menu').replace('#', '');
    return ['menu', 'gastro', 'banquet', 'cart', 'profile'].includes(page) ? page : 'menu';
  }

  function slug(value) {
    return String(value || '')
      .toLocaleLowerCase('ru-RU')
      .replace(/[^a-zа-яё0-9]+/gi, '-')
      .replace(/^-|-$/g, '');
  }

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function icon(name) {
    return `<svg class="icon" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
  }

  function foodImage(dish, className = '') {
    return `<img class="${className}" src="${esc(dish.image)}" alt="${esc(dish.name)}" loading="eager" decoding="async" onerror="this.onerror=null;this.src=window.__lagmanichFallback">`;
  }

  function stockSignature(source = state) {
    return Object.keys(source.stock || {}).filter((id) => source.stock[id] === false).sort().join(',');
  }

  function nowTime() {
    const now = new Date();
    return `${S.pad(now.getHours())}:${S.pad(now.getMinutes())}`;
  }

  function dateParts(key) {
    const date = S.fromKey(key);
    return { day: date.getDate(), month: date.getMonth(), year: date.getFullYear(), weekday: date.getDay() };
  }

  function formatDate(key, withYear = false) {
    const parts = dateParts(key);
    return `${parts.day} ${MONTHS[parts.month]}${withYear ? ` ${parts.year}` : ''}`;
  }

  function formatLongDate(key) {
    const parts = dateParts(key);
    return `${WEEKDAYS_FULL[parts.weekday]}, ${parts.day} ${MONTHS[parts.month]}`;
  }

  function dateLabel(key) {
    const today = S.dateKey();
    if (key === today) return 'Сегодня';
    if (key === S.keyForOffset(1)) return 'Завтра';
    return `${WEEKDAYS_SHORT[dateParts(key).weekday]}, ${formatDate(key)}`;
  }

  function weekDates() {
    const start = S.startOfWeek(new Date());
    start.setDate(start.getDate() + weekOffset * 7);
    return Array.from({ length: 7 }, (_, index) => S.dateKey(S.addDays(start, index)));
  }

  function weekRange() {
    const dates = weekDates();
    const first = dateParts(dates[0]);
    const last = dateParts(dates[6]);
    if (first.month === last.month) return `${first.day}–${last.day} ${MONTHS[first.month]}`;
    return `${first.day} ${MONTHS[first.month]} — ${last.day} ${MONTHS[last.month]}`;
  }

  function cartCount() {
    return state.cart.reduce((sum, item) => sum + item.qty, 0);
  }

  function cartTotal() {
    return state.cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  }

  function menuDishQty(dishId) {
    return state.cart
      .filter((item) => item.id === dishId && item.source === 'menu')
      .reduce((sum, item) => sum + item.qty, 0);
  }

  function fulfillmentLabel() {
    return state.fulfillment === 'delivery' ? 'Доставка' : 'Самовывоз';
  }

  function selectedBranch() {
    return D.branches.find((branch) => branch.id === state.pickupBranchId) || D.branches[0];
  }

  function normalizeAddress(value) {
    return String(value || '').toLocaleLowerCase('ru-RU').replace(/[.,]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function gastroAddressSelected() {
    if (state.fulfillment === 'pickup') return Boolean(selectedBranch().gastro);
    const address = normalizeAddress(state.profile.address);
    return address.includes('декабристов') && address.includes('45');
  }

  function fulfillmentDetails() {
    if (state.fulfillment === 'delivery') return state.profile.address || 'Адрес не указан';
    return `${selectedBranch().name} · ${selectedBranch().address}`;
  }

  function persist(nextState) {
    state = nextState;
    lastStockSignature = stockSignature(state);
    suppressStockToast = true;
    S.saveState(state);
    suppressStockToast = false;
  }

  function renderNav() {
    document.querySelectorAll('[data-nav]').forEach((link) => {
      link.classList.toggle('active', link.dataset.nav === currentPage);
      if (link.dataset.nav === currentPage) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    const badge = document.querySelector('.cart-badge');
    if (badge) {
      const count = cartCount();
      badge.textContent = count > 99 ? '99+' : count;
      badge.hidden = count === 0;
    }
  }

  function renderView() {
    const renderers = { menu: renderMenu, gastro: renderGastro, banquet: renderBanquet, cart: renderCart, profile: renderProfile };
    const content = (renderers[currentPage] || renderMenu)();
    view.innerHTML = currentPage === 'cart' ? renderOrderStatusBanner() + content : content;
    renderNav();
    if (currentPage === 'menu') setupMenuScrollSpy();
    else removeMenuScrollSpy();
    const titles = { menu: 'Меню', gastro: 'Гастро-буфет', banquet: 'Банкет', cart: 'Корзина', profile: 'Профиль' };
    document.title = `${titles[currentPage]} — Лагманыч`;
    if (currentPage === 'banquet') updateBanquetEstimate();
  }

  function setActiveFilter(filterId, scrollChip = false) {
    activeFilter = filterId;
    const chips = Array.from(document.querySelectorAll('.filter-chip'));
    chips.forEach((chip) => chip.classList.toggle('active', chip.dataset.filter === filterId));
    if (!scrollChip) return;
    const activeChip = chips.find((chip) => chip.dataset.filter === filterId);
    const rail = document.querySelector('.filter-rail');
    if (activeChip && rail) {
      const left = activeChip.offsetLeft - rail.clientWidth / 2 + activeChip.clientWidth / 2;
      rail.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
    }
  }

  function updateMenuScrollSpy() {
    if (currentPage !== 'menu' || Date.now() < filterScrollLockUntil) return;
    const ids = Object.keys(state.mainMenu || {});
    const threshold = 175;
    let current = 'all';
    ids.forEach((id) => {
      const section = document.getElementById(`main-category-${slug(id)}`);
      if (section && section.getBoundingClientRect().top <= threshold) current = id;
    });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 8 && ids.length) current = ids[ids.length - 1];
    if (current !== activeFilter) setActiveFilter(current, false);
  }

  function setupMenuScrollSpy() {
    removeMenuScrollSpy();
    menuScrollHandler = () => requestAnimationFrame(updateMenuScrollSpy);
    window.addEventListener('scroll', menuScrollHandler, { passive: true });
    window.addEventListener('resize', menuScrollHandler);
    const rail = document.querySelector('.filter-rail');
    if (rail) rail.scrollLeft = 0;
    updateMenuScrollSpy();
  }

  function removeMenuScrollSpy() {
    if (!menuScrollHandler) return;
    window.removeEventListener('scroll', menuScrollHandler);
    window.removeEventListener('resize', menuScrollHandler);
    menuScrollHandler = null;
  }

  function renderOrderStatusBanner() {
    if (!state.lastOrderId) return '';
    const order = state.orders.find((item) => item.id === state.lastOrderId);
    if (!order || order.status === 'done' || order.status === 'cancelled') return '';
    const statusText = { new: 'Заказ принят', cooking: 'Готовится', ready: 'Готов к выдаче', done: 'Завершён', cancelled: 'Отменён' };
    return `
      <button class="order-status-banner" type="button" data-action="open-order-status">
        <span class="status-banner-icon">${icon('clock')}</span>
        <span class="status-banner-copy"><strong>${statusText[order.status] || 'Заказ принят'}</strong><small>${esc(order.id)} · ${formatDate(order.date)} · ${esc(order.time)}</small></span>
        ${icon('arrow-right')}
      </button>`;
  }

  function showToast(message, isError = false) {
    const toast = document.createElement('div');
    toast.className = `toast${isError ? ' is-error' : ''}`;
    toast.innerHTML = `${icon(isError ? 'info' : 'check')}<span>${esc(message)}</span>`;
    toastRoot.appendChild(toast);
    window.setTimeout(() => {
      toast.classList.add('is-leaving');
      window.setTimeout(() => toast.remove(), 220);
    }, 2800);
  }

  function renderDishCard(dish) {
    const available = S.isAvailable(state, dish.id);
    const tags = (dish.tags || []).map((tag) => `<span class="tag${tag === 'Острое' ? ' is-spicy' : ''}">${esc(tag)}</span>`).join('');
    const badge = dish.badge && available ? `<span class="photo-badge">${esc(dish.badge)}</span>` : '';
    const quantity = menuDishQty(dish.id);
    const quantityControl = quantity > 0 ? `
      <div class="card-stepper" aria-label="Количество ${esc(dish.name)}">
        <button type="button" data-action="card-qty" data-id="${esc(dish.id)}" data-delta="-1" aria-label="Убрать одну порцию">${icon('minus')}</button>
        ${editingMenuDishId === dish.id ? `<input class="card-qty-input" type="number" min="1" max="99" inputmode="numeric" value="${quantity}" data-menu-dish-qty-input data-id="${esc(dish.id)}" aria-label="Количество ${esc(dish.name)}">` : `<button class="card-qty-value" type="button" data-action="edit-menu-qty" data-id="${esc(dish.id)}" aria-label="Ввести количество ${esc(dish.name)}">${quantity}</button>`}
        <button type="button" data-action="card-qty" data-id="${esc(dish.id)}" data-delta="1" aria-label="Добавить ещё одну порцию" ${available ? '' : 'disabled'}>${icon('plus')}</button>
      </div>` : `
      <button class="add-button" type="button" data-action="add-dish" data-id="${esc(dish.id)}" aria-label="${available ? `Добавить ${esc(dish.name)} в корзину` : `${esc(dish.name)} закончилось`}" ${available ? '' : 'disabled'}>${icon('plus')}</button>`;
    return `
      <article class="dish-card${available ? '' : ' is-out'}" id="dish-${esc(dish.id)}">
        <div class="dish-photo">
          ${foodImage(dish)}
          ${badge}
          ${available ? '' : '<span class="out-badge">Закончилось</span>'}
        </div>
        <div class="dish-body">
          <h3 class="dish-title">${esc(dish.name)}</h3>
          <p class="dish-description">${esc(dish.description)}</p>
          ${tags ? `<div class="dish-tags">${tags}</div>` : '<div class="dish-tags"></div>'}
          <div class="dish-bottom">
            <span class="price">${S.money(dish.price)}</span>
            ${quantityControl}
          </div>
        </div>
      </article>`;
  }

  function mainMenuDish(category, item) {
    return {
      id: item.id,
      name: item.name,
      price: Number(String(item.price).replace(/\D/g, '')) || 0,
      priceText: item.price,
      weight: item.weight,
      description: item.description || '',
      image: mainMenuImage(category),
      category
    };
  }

  function renderMainMenuCard(category, item, index) {
    const dish = mainMenuDish(category, item);
    return `
      <article class="main-menu-card wood-card" role="button" tabindex="0" data-action="open-main-item" data-category="${esc(category)}" data-index="${index}" aria-label="Подробнее о блюде ${esc(item.name)}">
        <div class="main-menu-photo">${foodImage(dish)}<span class="photo-badge">${esc(item.weight)}</span></div>
        <div class="main-menu-body">
          <h3>${esc(item.name)}</h3>
          <p>${esc(item.description)}</p>
          <div class="main-menu-bottom">
            <span class="price">${esc(item.price)}</span>
            <button class="add-button" type="button" data-action="add-main-menu" data-category="${esc(category)}" data-index="${index}" aria-label="Добавить ${esc(item.name)}">${icon('plus')}</button>
          </div>
        </div>
      </article>`;
  }

  function renderMenu() {
    const categories = Object.keys(state.mainMenu || {});
    const filters = [
      { id: 'all', label: 'Всё меню', target: 'menu-top' },
      ...categories.map((category) => ({ id: category, label: category, target: `main-category-${slug(category)}` }))
    ];
    const sections = categories.map((category) => {
      const items = state.mainMenu[category] || [];
      return `
        <section class="dish-section main-menu-section" id="main-category-${slug(category)}" data-category="${esc(category)}">
          <div class="section-heading">
            <div><h2>${esc(category)}</h2></div>
            <span class="count">${S.pad(items.length)}</span>
          </div>
          <div class="main-menu-grid">${items.map((item, index) => renderMainMenuCard(category, item, index)).join('')}</div>
        </section>`;
    }).join('');

    return `
      <div id="menu-top">
        <div class="page-intro">
          <div class="eyebrow">Готовим на огне</div>
          <h1>Меню</h1>
          <p class="page-subtitle">Узбекская кухня · доступно всегда</p>
        </div>

        <div class="fulfillment-card">
          <div class="fulfillment-label">
            <strong>Как получить заказ?</strong>
            <span>${icon('clock')} Приём заказов 08:00–20:30</span>
          </div>
          <div class="fulfillment-options">
            <button class="fulfillment-option${state.fulfillment === 'pickup' ? ' active' : ''}" type="button" data-action="set-fulfillment" data-mode="pickup" aria-pressed="${state.fulfillment === 'pickup'}">
              ${icon('bag')}<span>Самовывоз<small>Из кафе</small></span>
            </button>
            <button class="fulfillment-option${state.fulfillment === 'delivery' ? ' active' : ''}" type="button" data-action="set-fulfillment" data-mode="delivery" aria-pressed="${state.fulfillment === 'delivery'}">
              ${icon('bike')}<span>Доставка<small>По адресу</small></span>
            </button>
          </div>
          ${state.fulfillment === 'pickup' ? `
            <div class="fulfillment-details">
              <label for="pickup-branch">Выберите кафе</label>
              <select id="pickup-branch">
                ${D.branches.map((branch) => `<option value="${branch.id}" ${branch.id === state.pickupBranchId ? 'selected' : ''}>${esc(branch.name)} — ${esc(branch.address)}</option>`).join('')}
              </select>
            </div>` : `
            <div class="fulfillment-details">
              <label for="delivery-address">Адрес доставки</label>
              <input id="delivery-address" type="text" autocomplete="street-address" placeholder="Улица, дом, квартира" value="${esc(state.profile.address || '')}">
              <small>Адрес сохранится в профиле для следующего заказа.</small>
            </div>`}
        </div>
      </div>

      ${renderOrderStatusBanner()}

      <div class="filter-wrap">
        <div class="filter-rail" role="navigation" aria-label="Навигатор по меню">
          ${filters.map((filter) => `<button class="filter-chip${activeFilter === filter.id ? ' active' : ''}" type="button" data-action="scroll-filter" data-filter="${filter.id}" data-target="${filter.target}">${esc(filter.label)}</button>`).join('')}
        </div>
      </div>

      ${sections}

      <div class="menu-footnote">${icon('fire')} Готовим после вашего заказа — так вкуснее</div>
      <div class="menu-bottom-space" aria-hidden="true"></div>`;
  }

  function isInWindow(type) {
    const windowHours = TYPE_WINDOWS[type];
    const current = nowTime();
    return current >= windowHours.start && current < windowHours.end;
  }

  function renderGastroCard(dishId, type, date) {
    const dish = S.getDish(dishId);
    if (!dish) return '';
    const available = S.isAvailable(state, dish.id);
    const windowHours = TYPE_WINDOWS[type];
    const today = S.dateKey();
    const openNow = date === today && isInWindow(type);
    const buttonText = !available ? 'Закончилось' : openNow ? 'В корзину' : 'Предзаказ';
    const tags = (dish.tags || []).map((tag) => `<span class="tag${tag === 'Острое' ? ' is-spicy' : ''}">${esc(tag)}</span>`).join('');
    return `
      <article class="gastro-card wood-card${available ? '' : ' is-out'}">
        <div class="gastro-photo">
          ${foodImage(dish)}
          <span class="gastro-time">${icon('clock')}${windowHours.start} — ${windowHours.end}</span>
          ${available ? '' : '<span class="out-badge">Закончилось</span>'}
        </div>
        <div class="gastro-body">
          <div class="eyebrow">${TYPE_LABELS[type]} · меню дня</div>
          <h3>${esc(dish.name)}</h3>
          <p>${esc(dish.description)}</p>
          <div class="dish-tags">${tags || `<span class="tag">Буфет</span>`}</div>
          <div class="gastro-bottom">
            <span class="price">${S.money(dish.price)}</span>
            <button class="primary-button" type="button" data-action="add-gastro" data-id="${esc(dish.id)}" data-type="${type}" data-date="${esc(date)}" ${available ? '' : 'disabled'}>${buttonText}${available ? icon('plus') : ''}</button>
          </div>
        </div>
      </article>`;
  }

  function renderGastroLocked() {
    return `
      ${renderOrderStatusBanner()}
      <div class="page-intro">
        <div class="eyebrow">Восточный двор</div>
        <h1>Гастро-буфет</h1>
        <p class="page-subtitle">ул. Декабристов, 45</p>
      </div>
      <div class="gastro-hero wood-card">
        <img src="images/buffet.png" alt="Восточный двор — гастро-буфет и банкетный зал">
      </div>
      <div class="gastro-address">${icon('pin')}<span>ул. Декабристов, 45</span></div>
      <div class="gastro-locked wood-card">
        <div class="empty-plate">${icon('pin')}</div>
        <h2>Только этот адрес</h2>
        <p>Гастро-буфет работает исключительно по адресу: <strong>ул. Декабристов, 45</strong>. Выберите самовывоз из «Восточного двора» или укажите этот адрес для доставки.</p>
        <button class="primary-button full-width" type="button" data-action="choose-gastro-pickup">Самовывоз с Декабристов, 45</button>
        <button class="secondary-button full-width" type="button" data-action="choose-gastro-delivery" style="margin-top:9px">Доставить на этот адрес</button>
      </div>`;
  }

  function gastroMenuItemId(day, category, index) {
    const dayIndex = MENU_DAYS.indexOf(day);
    const categoryIndex = MENU_CATEGORIES.indexOf(category);
    return `gastro-menu-${dayIndex}-${categoryIndex}-${index}`;
  }

  function gastroMenuItemDish(day, category, index) {
    const item = (MENU_DATA[day] && MENU_DATA[day][category] && MENU_DATA[day][category][index]) || null;
    if (!item) return null;
    return {
      id: gastroMenuItemId(day, category, index),
      name: item.name,
      description: item.description || '',
      weight: item.weight,
      price: Number(String(item.price).replace(/\D/g, '')) || 0,
      image: gastroMenuImage(category),
      day,
      category
    };
  }

  function renderGastroMenuCard(day, category, item, index) {
    const dish = gastroMenuItemDish(day, category, index);
    if (!dish) return '';
    return `
      <article class="gastro-menu-card wood-card" role="button" tabindex="0" data-action="open-gastro-item" data-day="${esc(day)}" data-category="${esc(category)}" data-index="${index}" aria-label="Подробнее о блюде ${esc(item.name)}">
        <div class="gastro-menu-photo">
          ${foodImage(dish)}
          <span class="photo-badge">${esc(item.weight)}</span>
        </div>
        <div class="gastro-menu-body">
          <h3>${esc(item.name)}</h3>
          <div class="gastro-menu-bottom">
            <span class="price">${esc(item.price)}</span>
            <button class="add-button" type="button" data-action="add-gastro-menu" data-day="${esc(day)}" data-category="${esc(category)}" data-index="${index}" aria-label="Добавить ${esc(item.name)}">${icon('plus')}</button>
          </div>
        </div>
      </article>`;
  }

  function renderGastro() {
    if (!gastroAddressSelected()) return renderGastroLocked();
    const categoryOrder = ['Завтрак', 'Основное', 'Гарнир', 'Салат'];
    const categoryMeta = {
      Завтрак: { title: 'Завтраки', id: 'gastro-breakfast' },
      Основное: { title: 'Основное', id: 'gastro-main' },
      Гарнир: { title: 'Гарниры', id: 'gastro-sides' },
      Салат: { title: 'Салаты', id: 'gastro-salads' }
    };
    const sections = categoryOrder.map((category) => {
      const items = (MENU_DATA[gastroMenuDay] && MENU_DATA[gastroMenuDay][category]) || [];
      const meta = categoryMeta[category];
      return `
        <section class="gastro-menu-section" id="${meta.id}">
          <div class="gastro-menu-heading"><h2>${meta.title}</h2><span>${items.length} ${plural(items.length, ['блюдо', 'блюда', 'блюд'])}</span></div>
          <div class="gastro-menu-grid">
            ${items.map((item, index) => renderGastroMenuCard(gastroMenuDay, category, item, index)).join('')}
          </div>
        </section>`;
    }).join('');

    return `
      ${renderOrderStatusBanner()}
      <div class="page-intro">
        <div class="eyebrow">Восточный двор</div>
        <h1>Гастро-буфет</h1>
        <p class="page-subtitle">Меню на неделю · выберите день и категорию</p>
      </div>

      <div class="gastro-hero wood-card">
        <img src="images/buffet.png" alt="Восточный двор — гастро-буфет и банкетный зал">
      </div>
      <div class="gastro-address">${icon('pin')}<span>ул. Декабристов, 45</span></div>

      <div class="gastro-menu-chip-panel">
        <div class="gastro-menu-tabs" role="tablist" aria-label="Дни недели">
          ${MENU_DAYS.map((day) => `<button class="filter-chip${gastroMenuDay === day ? ' active' : ''}" type="button" role="tab" aria-selected="${gastroMenuDay === day}" data-action="gastro-menu-day" data-day="${esc(day)}">${esc(day)}</button>`).join('')}
        </div>
        <div class="gastro-menu-tabs gastro-menu-categories" role="tablist" aria-label="Категории блюд">
          ${categoryOrder.map((category) => `<button class="filter-chip${gastroMenuCategory === category ? ' active' : ''}" type="button" data-action="scroll-gastro-category" data-category="${esc(category)}" data-target="${categoryMeta[category].id}">${esc(categoryMeta[category].title)}</button>`).join('')}
        </div>
      </div>

      <div class="gastro-menu-day-heading"><h2>${esc(gastroMenuDay)}</h2></div>
      ${sections}
      <div class="menu-footnote">${icon('info')} Меню обновляется каждую неделю</div>`;
  }

  function defaultScheduleDate(type, preferred) {
    const today = S.dateKey();
    let date = preferred && preferred > today ? preferred : today;
    const end = TYPE_WINDOWS[type].end;
    if (date === today && nowTime() >= end) date = S.keyForOffset(1);
    return date;
  }

  function timeSlots(type, date) {
    const windowHours = TYPE_WINDOWS[type];
    const [startHour, startMinute] = windowHours.start.split(':').map(Number);
    const [endHour, endMinute] = windowHours.end.split(':').map(Number);
    const slots = [];
    let minutes = startHour * 60 + startMinute;
    const end = endHour * 60 + endMinute;
    const current = nowTime();
    while (minutes <= end) {
      const slot = `${S.pad(Math.floor(minutes / 60))}:${S.pad(minutes % 60)}`;
      if (date > S.dateKey() || slot >= current) slots.push(slot);
      minutes += 30;
    }
    return slots;
  }

  function renderScheduleModal() {
    if (!scheduleContext) return '';
    const dish = S.getDish(scheduleContext.dishId);
    if (!dish) return '';
    const type = scheduleContext.type;
    const baseDate = defaultScheduleDate(type, scheduleContext.date);
    const dates = Array.from({ length: 7 }, (_, index) => S.dateKey(S.addDays(S.fromKey(baseDate), index)));
    if (!dates.includes(scheduleContext.date)) scheduleContext.date = baseDate;
    const slots = timeSlots(type, scheduleContext.date);
    if (!slots.includes(scheduleContext.time)) scheduleContext.time = slots[0] || '';
    const windowHours = TYPE_WINDOWS[type];
    const receipt = state.fulfillment === 'delivery' ? 'доставки' : 'самовывоза';
    return `
      <div class="modal-header"><h2>Время ${receipt}</h2><button class="modal-close" type="button" data-action="close-modal" aria-label="Закрыть">${icon('x')}</button></div>
      <div class="modal-body">
        <div class="modal-selected-dish">
          ${foodImage(dish)}
          <div><h3>${esc(dish.name)}</h3><p>${TYPE_LABELS[type]} · ${windowHours.start}–${windowHours.end} · ${S.money(dish.price)}</p></div>
        </div>
        <p class="modal-description">Блюда гастро-буфета принимаются только в своём интервале. Выберите день и удобное время ${receipt}.</p>
        <div class="schedule-label">День</div>
        <div class="date-options">
          ${dates.map((key) => `<button class="date-option${key === scheduleContext.date ? ' active' : ''}" type="button" data-action="schedule-date" data-date="${key}"><small>${esc(dateLabel(key))}</small><strong>${formatDate(key)}</strong></button>`).join('')}
        </div>
        <div class="schedule-label">Время · ${windowHours.start}–${windowHours.end}</div>
        ${slots.length ? `<div class="time-grid">${slots.map((slot) => `<button class="time-slot${slot === scheduleContext.time ? ' active' : ''}" type="button" data-action="schedule-time" data-time="${slot}">${slot}</button>`).join('')}</div>` : '<p class="modal-description">На эту дату свободного времени в интервале нет. Выберите другой день.</p>'}
        <div class="modal-actions">
          <button class="secondary-button" type="button" data-action="close-modal">Отмена</button>
          <button class="primary-button" type="button" data-action="confirm-schedule" ${scheduleContext.time ? '' : 'disabled'}>В корзину ${icon('arrow-right')}</button>
        </div>
      </div>`;
  }

  function renderCart() {
    if (!state.cart.length) {
      return `
        <div class="page-intro"><div class="eyebrow">Ваш заказ</div><h1>Корзина</h1><p class="page-subtitle">Здесь появятся выбранные блюда</p></div>
        <div class="empty-state wood-card">
          <div class="empty-plate">${icon('plate')}</div>
          <h2>Пока пусто</h2>
          <p>Выберите лагман, манты или плов — мы приготовим всё на свежем огне.</p>
          <button class="primary-button" type="button" data-action="go-menu">Перейти в меню ${icon('arrow-right')}</button>
        </div>`;
    }
    const items = state.cart.map((item) => {
      const dish = S.getDish(item.id) || {
        id: item.id,
        name: item.name || 'Блюдо гастро-буфета',
        image: item.image || 'assets/food/lagman.svg',
        price: item.price
      };
      const schedule = item.source === 'gastro' ? `${formatDate(item.date, true)} · ${item.time}` : 'Как можно скорее';
      return `
        <article class="cart-item wood-card">
          ${foodImage(dish, 'cart-item-photo')}
          <div class="cart-item-body">
            <div class="cart-item-top"><h3>${esc(dish.name)}</h3><button class="remove-button" type="button" data-action="remove-cart" data-key="${esc(item.key)}" aria-label="Удалить ${esc(dish.name)}">${icon('trash')}</button></div>
            <div class="cart-schedule">${esc(schedule)}${item.source === 'gastro' ? ` · ${TYPE_LABELS[item.type] || 'Буфет'}` : ''}</div>
            <div class="cart-item-bottom">
              <div class="qty-control">
                <button type="button" data-action="qty-change" data-key="${esc(item.key)}" data-delta="-1" aria-label="Уменьшить количество">${icon('minus')}</button>
                ${editingCartKey === item.key ? `<input class="qty-input" type="number" min="1" max="99" inputmode="numeric" value="${item.qty}" data-cart-qty-input data-key="${esc(item.key)}" aria-label="Количество ${esc(dish.name)}">` : `<button class="qty-value" type="button" data-action="edit-cart-qty" data-key="${esc(item.key)}" aria-label="Изменить количество ${esc(dish.name)}">${item.qty}</button>`}
                <button type="button" data-action="qty-change" data-key="${esc(item.key)}" data-delta="1" aria-label="Увеличить количество">${icon('plus')}</button>
              </div>
              <span class="price">${S.money(item.price * item.qty)}</span>
            </div>
          </div>
        </article>`;
    }).join('');
    return `
      <div class="page-intro"><div class="eyebrow">Ваш заказ</div><h1>Корзина</h1><p class="page-subtitle">${cartCount()} ${plural(cartCount(), ['позиция', 'позиции', 'позиций'])} · ${fulfillmentLabel()}</p></div>
      <div class="cart-list">${items}</div>
      <div class="summary-card wood-card">
        <div class="summary-row"><span>Способ получения</span><strong>${fulfillmentLabel()}</strong></div>
        <div class="summary-row"><span>${state.fulfillment === 'delivery' ? 'Адрес' : 'Кафе'}</span><strong class="summary-detail">${esc(fulfillmentDetails())}</strong></div>
        <div class="summary-row"><span>Блюда</span><strong>${S.money(cartTotal())}</strong></div>
        <div class="summary-row"><span>${state.fulfillment === 'delivery' ? 'Доставка' : 'Упаковка'}</span><strong>Бесплатно</strong></div>
        <div class="summary-row total"><span>Итого</span><strong>${S.money(cartTotal())}</strong></div>
        <button class="primary-button full-width" type="button" data-action="checkout">Оформить заказ ${icon('arrow-right')}</button>
        <p class="summary-note">${icon('clock')} Время подтвердит администратор</p>
      </div>`;
  }

  function plural(number, forms) {
    const mod10 = number % 10;
    const mod100 = number % 100;
    if (mod10 === 1 && mod100 !== 11) return forms[0];
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms[1];
    return forms[2];
  }

  function renderCheckoutModal() {
    return `
      <div class="modal-header"><h2>Оформление</h2><button class="modal-close" type="button" data-action="close-modal" aria-label="Закрыть">${icon('x')}</button></div>
      <div class="modal-body">
        <p class="modal-description">${fulfillmentLabel()} · ${cartCount()} ${plural(cartCount(), ['позиция', 'позиции', 'позиций'])} · <strong>${S.money(cartTotal())}</strong></p>
        <form id="checkout-form">
          <div class="form-grid">
            <div class="form-field full"><label for="checkout-name">Ваше имя</label><input id="checkout-name" name="name" required autocomplete="name" placeholder="Как к вам обращаться" value="${esc(state.profile.name || '')}"></div>
            <div class="form-field full"><label for="checkout-phone">Телефон</label><input id="checkout-phone" name="phone" type="tel" required autocomplete="tel" placeholder="+7 999 000-00-00" value="${esc(state.profile.phone || '')}"></div>
            ${state.fulfillment === 'delivery' ? `<div class="form-field full"><label for="checkout-address">Адрес доставки</label><input id="checkout-address" name="address" required autocomplete="street-address" placeholder="Улица, дом, квартира" value="${esc(state.profile.address || '')}"></div>` : `<div class="form-field full"><label>Кафе самовывоза</label><input value="${esc(fulfillmentDetails())}" readonly></div>`}
            <div class="form-field full"><label for="checkout-comment">Комментарий</label><textarea id="checkout-comment" name="comment" placeholder="Домофон, пожелания к блюдам"></textarea></div>
          </div>
          <p class="form-note">Если в корзине блюда на разные даты или время, мы оформим отдельные заказы для каждого интервала.</p>
          <button class="primary-button full-width" type="submit" style="margin-top:15px">Подтвердить заказ ${icon('check')}</button>
        </form>
      </div>`;
  }

  function renderSuccessModal(orderIds) {
    const isOrder = Array.isArray(orderIds);
    return `
      <div class="modal-header"><h2>${isOrder ? 'Ваш заказ принят' : 'Заявка отправлена'}</h2><button class="modal-close" type="button" data-action="close-modal" aria-label="Закрыть">${icon('x')}</button></div>
      <div class="modal-body success-content">
        <div class="success-mark">${icon('check')}</div>
        <h3>${isOrder ? 'Ваш заказ принят' : 'Спасибо, что выбрали нас!'}</h3>
        <p>${isOrder ? `Номер${orderIds.length > 1 ? 'а заказов' : ' заказа'}: <strong>${esc(orderIds.join(', '))}</strong>` : 'Наш менеджер в ближайшее время свяжется с вами.'}</p>
        <button class="primary-button full-width" type="button" data-action="${isOrder ? 'view-order-status' : 'close-modal'}" style="margin-top:14px">${isOrder ? 'Посмотреть статус заказа' : 'Готово'} ${icon('arrow-right')}</button>
      </div>`;
  }

  function renderBanquetDishCard(dish) {
    const quantity = banquetQuantities[dish.id] || 0;
    const quantityControl = quantity > 0 ? `
      <div class="card-stepper" aria-label="Порции ${esc(dish.name)}">
        <button type="button" data-action="banquet-qty" data-id="${esc(dish.id)}" data-delta="-1" aria-label="Уменьшить количество порций">${icon('minus')}</button>
        ${editingBanquetDishId === dish.id ? `<input class="card-qty-input" type="number" min="1" max="99" inputmode="numeric" value="${quantity}" data-banquet-dish-qty-input data-id="${esc(dish.id)}" aria-label="Количество порций ${esc(dish.name)}">` : `<button class="card-qty-value" type="button" data-action="edit-banquet-qty" data-id="${esc(dish.id)}" aria-label="Ввести количество порций ${esc(dish.name)}">${quantity}</button>`}
        <button type="button" data-action="banquet-qty" data-id="${esc(dish.id)}" data-delta="1" aria-label="Добавить порции">${icon('plus')}</button>
      </div>` : `
      <button class="add-button" type="button" data-action="banquet-qty" data-id="${esc(dish.id)}" data-delta="1" aria-label="Добавить порции ${esc(dish.name)}">${icon('plus')}</button>`;
    return `
      <article class="dish-card banquet-menu-card" id="banquet-dish-${esc(dish.id)}">
        <div class="dish-photo">${foodImage(dish)}</div>
        <div class="dish-body">
          <h3 class="dish-title">${esc(dish.name)}</h3>
          <p class="dish-description">${esc(dish.description)}</p>
          <div class="dish-tags"><span class="tag">${esc(dish.portion)}</span><span class="tag">${S.money(dish.price)} за порцию</span></div>
          <div class="dish-bottom">
            <span class="price">${S.money(dish.price)}</span>
            ${quantityControl}
          </div>
        </div>
      </article>`;
  }

  function renderBanquetCart() {
    const entries = Object.entries(banquetQuantities)
      .map(([id, qty]) => ({ dish: D.banquetDishes.find((item) => item.id === id), qty }))
      .filter((entry) => entry.dish && entry.qty > 0);
    if (!entries.length) {
      return `
        <section class="banquet-cart wood-card is-empty" id="banquet-cart">
          <div class="banquet-cart-heading"><span class="prep-icon">${icon('bag')}</span><div><h2>Корзина банкета</h2><p>Выберите блюда и порции в меню ниже</p></div></div>
        </section>`;
    }
    const total = entries.reduce((sum, entry) => sum + entry.dish.price * entry.qty, 0);
    const portions = entries.reduce((sum, entry) => sum + entry.qty, 0);
    return `
      <section class="banquet-cart wood-card" id="banquet-cart">
        <div class="banquet-cart-heading"><span class="prep-icon">${icon('bag')}</span><div><h2>Корзина банкета</h2><p>${portions} ${plural(portions, ['порция', 'порции', 'порций'])} · ${entries.length} ${plural(entries.length, ['блюдо', 'блюда', 'блюд'])}</p></div><strong class="price">${S.money(total)}</strong></div>
        <div class="banquet-cart-list">
          ${entries.map(({ dish, qty }) => `
            <article class="banquet-cart-item">
              ${foodImage(dish, 'banquet-cart-photo')}
              <div class="banquet-cart-item-copy"><h3>${esc(dish.name)}</h3><small>${S.money(dish.price)} за порцию</small>
                <div class="qty-control">
                  <button type="button" data-action="banquet-qty" data-id="${esc(dish.id)}" data-delta="-1" aria-label="Уменьшить количество порций">${icon('minus')}</button>
                  ${editingBanquetDishId === dish.id ? `<input class="qty-input" type="number" min="1" max="99" inputmode="numeric" value="${qty}" data-banquet-qty-input data-id="${esc(dish.id)}" aria-label="Количество порций ${esc(dish.name)}">` : `<button class="qty-value" type="button" data-action="edit-banquet-qty" data-id="${esc(dish.id)}" aria-label="Ввести количество порций">${qty}</button>`}
                  <button type="button" data-action="banquet-qty" data-id="${esc(dish.id)}" data-delta="1" aria-label="Добавить порции">${icon('plus')}</button>
                </div>
              </div>
              <div class="banquet-cart-item-end"><span class="price">${S.money(dish.price * qty)}</span><button class="remove-button" type="button" data-action="banquet-cart-remove" data-id="${esc(dish.id)}" aria-label="Удалить ${esc(dish.name)}">${icon('trash')}</button></div>
            </article>`).join('')}
        </div>
        <button class="primary-button full-width" type="button" data-action="scroll-banquet-form" style="margin-top:13px">К оформлению заявки ${icon('arrow-right')}</button>
      </section>`;
  }

  function renderBanquet() {
    const tomorrow = S.keyForOffset(1);
    const defaultDate = S.keyForOffset(7);
    const menuSections = D.banquetCategories.map((category) => {
      const items = D.banquetDishes.filter((dish) => dish.category === category.id);
      return `
        <section class="dish-section banquet-category" id="banquet-category-${category.id}">
          <div class="section-heading">
            <div><h2>${esc(category.title)}</h2><p>${esc(category.subtitle)}</p></div>
            <span class="count">${S.pad(items.length)}</span>
          </div>
          <div class="dish-grid">${items.map(renderBanquetDishCard).join('')}</div>
        </section>`;
    }).join('');

    return `
      <div class="page-intro"><div class="eyebrow">Ваш праздник</div><h1>Банкет</h1></div>
      <div class="gastro-hero wood-card">
        <img src="images/buffet.png" alt="Восточный двор — гастро-буфет и банкетный зал">
      </div>
      <div class="gastro-address">${icon('pin')}<span>ул. Декабристов, 45</span></div>
      <div class="info-banner">${icon('sparkles')}<div><strong>До 60 гостей</strong><p>Укажите длительность мероприятия и точное количество порций каждого блюда. Администратор подтвердит бронирование.</p></div></div>
      <form class="form-card wood-card" id="banquet-form">
        <h2 class="form-section-title">${icon('calendar')} Дата и гости</h2>
        <div class="form-grid">
          <div class="form-field"><label for="banquet-date">Дата мероприятия</label><input id="banquet-date" name="date" type="date" min="${tomorrow}" required value="${defaultDate}"></div>
          <div class="form-field"><label for="banquet-time">Время начала</label><input id="banquet-time" name="time" type="time" min="10:00" max="23:00" required value="18:00"></div>
          <div class="form-field"><label for="banquet-duration">Бронирование на</label><select id="banquet-duration" name="duration" required><option value="1">1 час</option><option value="2" selected>2 часа</option><option value="3">3 часа</option><option value="4">4 часа</option><option value="5">5 часов</option></select></div>
          <div class="form-field"><label for="banquet-guests">Количество гостей</label><input id="banquet-guests" name="guests" type="number" min="1" max="60" inputmode="numeric" required value="20" placeholder="До 60"><small class="field-hint">Максимум 60 гостей</small></div>
        </div>
        <div class="banquet-hall-notice" id="banquet-hall-notice" role="note">${icon('info')}<span>При бронировании до 40 гостей зал работает в обычном режиме (открыт для всех посетителей)</span></div>
        <div class="summary-row total" style="margin-top:13px"><span>Выбранные порции</span><strong id="banquet-estimate">0 ₽</strong></div>
        <div class="form-divider"></div>
        <h2 class="form-section-title">${icon('phone')} Контакты</h2>
        <div class="form-grid">
          <div class="form-field"><label for="banquet-name">Ваше имя</label><input id="banquet-name" name="name" required autocomplete="name" placeholder="Имя" value="${esc(state.profile.name || '')}"></div>
          <div class="form-field"><label for="banquet-phone">Телефон</label><input id="banquet-phone" name="phone" type="tel" required autocomplete="tel" placeholder="+7 999 000-00-00" value="${esc(state.profile.phone || '')}"></div>
          <div class="form-field full"><label for="banquet-comment">Пожелания</label><textarea id="banquet-comment" name="comment" placeholder="Повод, сервировка, алкоголь, особые пожелания"></textarea></div>
        </div>
        <button class="primary-button full-width" type="submit" style="margin-top:17px">Отправить заявку ${icon('arrow-right')}</button>
        <p class="form-note">Отправка заявки не обязывает к оплате. Стоимость и меню подтвердит администратор.</p>
      </form>
      ${renderBanquetCart()}
      <div class="banquet-menu-heading"><div class="eyebrow">Меню по порциям</div><h2>Банкетное меню</h2></div>
      <div class="filter-wrap banquet-filter-wrap">
        <div class="filter-rail" role="navigation" aria-label="Категории банкетного меню">
          <button class="filter-chip${banquetActiveFilter === 'all' ? ' active' : ''}" type="button" data-action="scroll-banquet-filter" data-filter="all" data-target="banquet-menu-top">Всё меню</button>
          ${D.banquetCategories.map((category) => `<button class="filter-chip${banquetActiveFilter === category.id ? ' active' : ''}" type="button" data-action="scroll-banquet-filter" data-filter="${category.id}" data-target="banquet-category-${category.id}">${esc(category.title)}</button>`).join('')}
        </div>
      </div>
      <div id="banquet-menu-top"></div>
      ${menuSections}`;
  }

  function banquetTotal() {
    return Object.entries(banquetQuantities).reduce((sum, [id, qty]) => {
      const dish = D.banquetDishes.find((item) => item.id === id);
      return sum + (dish ? dish.price * qty : 0);
    }, 0);
  }

  function updateBanquetEstimate() {
    const estimate = document.getElementById('banquet-estimate');
    const notice = document.getElementById('banquet-hall-notice');
    const guests = Number((document.getElementById('banquet-guests') || {}).value) || 0;
    if (notice) {
      const isPrivate = guests > 40;
      notice.classList.toggle('is-private', isPrivate);
      notice.querySelector('span').textContent = isPrivate
        ? 'При бронировании более 40 гостей зал полностью закрывается для мероприятия (только ваши гости)'
        : 'При бронировании до 40 гостей зал работает в обычном режиме (открыт для всех посетителей)';
    }
    if (!estimate) return;
    const portions = Object.values(banquetQuantities).reduce((sum, qty) => sum + qty, 0);
    estimate.textContent = `${S.money(banquetTotal())} · ${portions} ${plural(portions, ['порция', 'порции', 'порций'])}`;
  }

  function changeBanquetQty(dishId, delta) {
    const dish = D.banquetDishes.find((item) => item.id === dishId);
    if (!dish) return;
    const next = Math.max(0, (banquetQuantities[dishId] || 0) + delta);
    editingBanquetDishId = null;
    if (next) banquetQuantities[dishId] = next;
    else delete banquetQuantities[dishId];
    state.banquetCart = { ...banquetQuantities };
    persist(state);
    updateBanquetEstimate();
  }

  function renderProfile() {
    const profile = state.profile;
    const initials = (profile.name || 'Гость').split(/\s+/).slice(0, 2).map((part) => part[0] || '').join('').toUpperCase();
    const orders = [...state.orders].sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`));
    const history = orders.length ? orders.map((order) => `
      <article class="history-card">
        <div class="history-top"><strong>${esc(order.id)}</strong><span class="status-pill">${STATUS_LABELS[order.status] || order.status}</span></div>
        <p>${formatDate(order.date, true)} · ${esc(order.time)} · ${order.fulfillment === 'delivery' ? 'Доставка' : 'Самовывоз'}</p>
        <p>${order.items.map((item) => `${esc((S.getDish(item.id) || {}).name || item.name || 'Блюдо')} × ${item.qty}`).join(', ')}</p>
        <div class="history-bottom"><span>${order.type === 'preorder' ? 'Предзаказ' : 'Текущий заказ'}</span><span class="price">${S.money(order.total)}</span></div>
      </article>`).join('') : '<p class="modal-description">Заказов пока нет. Самое время выбрать любимое блюдо.</p>';

    return `
      <div class="page-intro"><div class="eyebrow">Личный кабинет</div><h1>Профиль</h1><p class="page-subtitle">Данные, история и уведомления</p></div>
      <div class="profile-hero">
        <div class="profile-avatar">${esc(initials)}</div>
        <div class="profile-copy"><h2>${esc(profile.name || 'Гость')}</h2><p>${esc(profile.phone || 'Добавьте контактные данные')}</p></div>
      </div>
      <form class="profile-card wood-card" id="profile-form">
        <h2 class="form-section-title">${icon('edit')} Личные данные</h2>
        <div class="form-grid">
          <div class="form-field full"><label for="profile-name">Имя</label><input id="profile-name" name="name" autocomplete="name" placeholder="Ваше имя" value="${esc(profile.name || '')}"></div>
          <div class="form-field full"><label for="profile-phone">Телефон</label><input id="profile-phone" name="phone" type="tel" autocomplete="tel" placeholder="+7 999 000-00-00" value="${esc(profile.phone || '')}"></div>
          <div class="form-field full"><label for="profile-address">Адрес доставки</label><input id="profile-address" name="address" autocomplete="street-address" placeholder="Улица, дом, квартира" value="${esc(profile.address || '')}"></div>
          <div class="form-field full"><label for="profile-email">Email</label><input id="profile-email" name="email" type="email" autocomplete="email" placeholder="mail@example.ru" value="${esc(profile.email || '')}"></div>
          <div class="form-field full"><label for="profile-birthday">День рождения</label><input id="profile-birthday" name="birthday" type="date" value="${esc(profile.birthday || '')}"></div>
        </div>
        <button class="primary-button full-width" type="submit" style="margin-top:15px">Сохранить ${icon('check')}</button>
      </form>
      <div class="profile-card wood-card">
        <h2 class="form-section-title">${icon('bell')} Уведомления</h2>
        ${[
          ['orders', 'Статусы заказов', 'Готовность и подтверждение заказа'],
          ['buffet', 'Гастро-буфет', 'Блюда дня и изменения расписания'],
          ['offers', 'Новости и акции', 'Специальные предложения кафе']
        ].map(([key, title, description]) => `
          <label class="notification-row">
            <span><strong>${title}</strong><small>${description}</small></span>
            <span class="switch"><input class="notification-toggle" type="checkbox" data-key="${key}" ${profile.notifications[key] ? 'checked' : ''}><span class="switch-track"></span></span>
          </label>`).join('')}
      </div>
      <div class="profile-card wood-card">
        <h2 class="form-section-title">${icon('bag')} История заказов</h2>
        <div class="history-list">${history}</div>
      </div>`;
  }

  function renderOrderDetailsModal() {
    const order = state.orders.find((item) => item.id === orderDetailId);
    if (!order) return '';
    const steps = [
      { id: 'new', label: 'Заказ принят' },
      { id: 'cooking', label: 'Готовится' },
      { id: 'ready', label: 'Готов к выдаче' },
      { id: 'done', label: 'Завершён' }
    ];
    const currentIndex = Math.max(0, steps.findIndex((step) => step.id === order.status));
    return `
      <div class="modal-header"><h2>${esc(order.id)}</h2><button class="modal-close" type="button" data-action="close-modal" aria-label="Закрыть">${icon('x')}</button></div>
      <div class="modal-body">
        <p class="modal-description">${formatDate(order.date, true)} · ${esc(order.time)} · ${order.fulfillment === 'delivery' ? 'Доставка' : 'Самовывоз'}</p>
        <div class="order-status-steps">
          ${steps.map((step, index) => `<div class="order-status-step${index <= currentIndex ? ' is-active' : ''}"><span>${index <= currentIndex ? icon('check') : index + 1}</span><strong>${step.label}</strong></div>`).join('')}
        </div>
        <div class="cart-list">${order.items.map((item) => {
          const dish = S.getDish(item.id) || { name: item.name || 'Блюдо', image: item.image || '', price: item.price };
          return `<div class="summary-row"><span>${esc(dish.name)} × ${item.qty}</span><strong>${S.money(item.price * item.qty)}</strong></div>`;
        }).join('')}</div>
        <div class="summary-row total"><span>Итого</span><strong>${S.money(order.total)}</strong></div>
        <button class="secondary-button full-width" type="button" data-action="close-modal" style="margin-top:15px">Закрыть</button>
      </div>`;
  }

  function renderMainItemModal() {
    if (!mainItemContext) return '';
    const dish = mainItemContext;
    return `
      <div class="modal-header"><h2>${esc(dish.name)}</h2><button class="modal-close" type="button" data-action="close-modal" aria-label="Закрыть">${icon('x')}</button></div>
      <div class="modal-body gastro-item-modal-body">
        <div class="gastro-item-modal-photo">${foodImage(dish)}<span class="photo-badge">${esc(dish.weight)}</span></div>
        <div class="gastro-item-modal-info"><span>${esc(dish.category)} · ${esc(dish.weight)}</span><strong>${esc(dish.priceText)}</strong></div>
        <p class="gastro-item-description">${esc(dish.description || 'Традиционное восточное блюдо, приготовленное по домашнему рецепту')}</p>
        <button class="primary-button full-width" type="button" data-action="add-main-modal">Добавить в корзину ${icon('plus')}</button>
      </div>`;
  }

  function renderGastroItemModal() {
    if (!gastroItemContext) return '';
    const dish = gastroItemContext;
    return `
      <div class="modal-header"><h2>${esc(dish.name)}</h2><button class="modal-close" type="button" data-action="close-modal" aria-label="Закрыть">${icon('x')}</button></div>
      <div class="modal-body gastro-item-modal-body">
        <div class="gastro-item-modal-photo">${foodImage(dish)}<span class="photo-badge">${esc(dish.weight)}</span></div>
        <div class="gastro-item-modal-info"><span>${esc(dish.category)} · ${esc(dish.day)}</span><strong>${S.money(dish.price)}</strong></div>
        <p class="gastro-item-description">${esc(dish.description || 'Традиционное восточное блюдо, приготовленное по домашнему рецепту')}</p>
        <button class="primary-button full-width" type="button" data-action="add-gastro-modal">Добавить в корзину ${icon('plus')}</button>
      </div>`;
  }

  function renderModal() {
    if (!activeModal) return;
    let content = '';
    if (activeModal === 'schedule') content = renderScheduleModal();
    if (activeModal === 'gastro-item') content = renderGastroItemModal();
    if (activeModal === 'main-item') content = renderMainItemModal();
    if (activeModal === 'checkout') content = renderCheckoutModal();
    if (activeModal === 'success') content = renderSuccessModal(successOrderIds);
    if (activeModal === 'order-details') content = renderOrderDetailsModal();
    modalRoot.innerHTML = content ? `<div class="modal-backdrop"><div class="modal-sheet${activeModal === 'gastro-item' || activeModal === 'main-item' ? ' gastro-item-modal' : ''}" role="dialog" aria-modal="true">${content}</div></div>` : '';
    document.body.style.overflow = activeModal && content ? 'hidden' : '';
  }

  let successOrderIds = [];

  function openModal(type) {
    activeModal = type;
    renderModal();
    document.body.style.overflow = 'hidden';
    window.setTimeout(() => {
      const target = modalRoot.querySelector('.modal-close') || modalRoot.querySelector('input, button');
      if (target) target.focus({ preventScroll: true });
    }, 30);
  }

  function closeModal() {
    activeModal = null;
    scheduleContext = null;
    gastroItemContext = null;
    mainItemContext = null;
    orderDetailId = null;
    modalRoot.innerHTML = '';
    document.body.style.overflow = '';
  }

  function addToCart(dish, options = {}) {
    const source = options.source || 'menu';
    const date = options.date || S.dateKey();
    const time = options.time || nowTime();
    const type = options.type || '';
    const key = [dish.id, source, date, time, type].join('|');
    const existing = state.cart.find((item) => item.key === key);
    if (existing) {
      existing.qty += 1;
    } else {
      state.cart.push({ key, id: dish.id, name: dish.name || '', image: dish.image || '', weight: dish.weight || '', qty: 1, price: dish.price, source, date, time, type });
    }
    persist(state);
    showToast(`${dish.name} — в корзине`);
  }

  function changeMenuDishQty(dishId, delta) {
    const dish = S.getDish(dishId);
    if (!dish) return;
    editingMenuDishId = null;
    let item = state.cart.find((entry) => entry.id === dishId && entry.source === 'menu');
    if (delta > 0 && !S.isAvailable(state, dishId)) {
      showToast('Это блюдо закончилось', true);
      return;
    }
    if (!item && delta > 0) {
      const date = S.dateKey();
      const time = nowTime();
      const key = [dish.id, 'menu', date, time, ''].join('|');
      item = { key, id: dish.id, qty: 0, price: dish.price, source: 'menu', date, time, type: '' };
      state.cart.push(item);
    }
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) state.cart = state.cart.filter((entry) => entry.key !== item.key);
    persist(state);
  }

  function handleGastroAdd(dishId, type, date) {
    const dish = S.getDish(dishId);
    if (!dish || !S.isAvailable(state, dishId)) {
      showToast('Это блюдо закончилось', true);
      return;
    }
    if (date === S.dateKey() && isInWindow(type)) {
      addToCart(dish, { source: 'gastro', type, date, time: nowTime() });
      return;
    }
    scheduleContext = { dishId, type, date: defaultScheduleDate(type, date), time: '' };
    openModal('schedule');
  }

  function completeCheckout(form) {
    if (!state.cart.length) return;
    const data = new FormData(form);
    const name = String(data.get('name') || '').trim();
    const phone = String(data.get('phone') || '').trim();
    if (name.length < 2) {
      showToast('Укажите имя', true);
      return;
    }
    if (phone.replace(/\D/g, '').length < 10) {
      showToast('Проверьте номер телефона', true);
      return;
    }
    if (state.fulfillment === 'delivery' && String(data.get('address') || '').trim().length < 5) {
      showToast('Укажите адрес доставки', true);
      return;
    }

    const groups = new Map();
    state.cart.forEach((item) => {
      const groupKey = `${item.date}|${item.time}|${item.source}|${item.type}`;
      if (!groups.has(groupKey)) groups.set(groupKey, []);
      groups.get(groupKey).push(item);
    });

    const newOrders = [];
    groups.forEach((items) => {
      const first = items[0];
      const orderId = `ЛГ-${String(Date.now() + newOrders.length).slice(-5)}`;
      const order = {
        id: orderId,
        date: first.date,
        time: first.time,
        type: first.source === 'menu' && first.date === S.dateKey() ? 'current' : 'preorder',
        status: 'new',
        customer: name,
        phone,
        fulfillment: state.fulfillment,
        branchId: state.fulfillment === 'pickup' ? selectedBranch().id : '',
        branchName: state.fulfillment === 'pickup' ? selectedBranch().name : '',
        address: state.fulfillment === 'delivery' ? String(data.get('address') || '').trim() : selectedBranch().address,
        comment: String(data.get('comment') || '').trim(),
        items: items.map((item) => ({ id: item.id, name: item.name || '', image: item.image || '', weight: item.weight || '', qty: item.qty, price: item.price })),
        total: items.reduce((sum, item) => sum + item.qty * item.price, 0),
        createdAt: new Date().toISOString()
      };
      newOrders.push(order);
    });

    state.orders = [...newOrders, ...state.orders];
    state.cart = [];
    state.lastOrderId = newOrders[0].id;
    state.profile.name = name;
    state.profile.phone = phone;
    if (state.fulfillment === 'delivery') state.profile.address = String(data.get('address') || '').trim();
    persist(state);
    successOrderIds = newOrders.map((order) => order.id);
    openModal('success');
  }

  function submitBanquet(form) {
    const data = new FormData(form);
    const items = Object.entries(banquetQuantities)
      .filter(([, qty]) => qty > 0)
      .map(([id, qty]) => {
        const dish = D.banquetDishes.find((item) => item.id === id);
        return dish ? { id, qty, price: dish.price, name: dish.name } : null;
      })
      .filter(Boolean);
    const guests = Number(data.get('guests'));
    const durationHours = Number(data.get('duration'));
    const date = String(data.get('date') || '');
    const phone = String(data.get('phone') || '').trim();
    const name = String(data.get('name') || '').trim();
    if (!date || date < S.keyForOffset(1)) {
      showToast('Выберите дату не раньше завтрашнего дня', true);
      return;
    }
    if (!items.length) {
      showToast('Выберите хотя бы одно блюдо и укажите порции', true);
      return;
    }
    if (!name || phone.replace(/\D/g, '').length < 10) {
      showToast('Проверьте имя и телефон', true);
      return;
    }
    if (guests < 1 || guests > 60) {
      showToast('Банкеты доступны от 1 до 60 гостей', true);
      return;
    }
    if (durationHours < 1 || durationHours > 5) {
      showToast('Выберите длительность от 1 до 5 часов', true);
      return;
    }
    const requestId = `БК-${String(Date.now()).slice(-5)}`;
    state.banquetRequests.push({
      id: requestId,
      date,
      time: String(data.get('time') || ''),
      durationHours,
      guests,
      customer: name,
      phone,
      comment: String(data.get('comment') || '').trim(),
      items,
      dishIds: items.map((item) => item.id),
      total: items.reduce((sum, item) => sum + item.qty * item.price, 0),
      status: 'new',
      createdAt: new Date().toISOString()
    });
    state.profile.name = name;
    state.profile.phone = phone;
    banquetQuantities = {};
    state.banquetCart = {};
    persist(state);
    successOrderIds = requestId;
    openModal('success');
    renderView();
  }

  document.addEventListener('click', (event) => {
    if (event.target.classList.contains('modal-backdrop')) {
      closeModal();
      return;
    }
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const action = button.dataset.action;

    if (action === 'set-fulfillment') {
      state.fulfillment = button.dataset.mode === 'delivery' ? 'delivery' : 'pickup';
      persist(state);
      showToast(state.fulfillment === 'delivery' ? 'Укажите адрес доставки' : `Самовывоз: ${selectedBranch().name}`);
    }

    if (action === 'choose-gastro-pickup') {
      state.fulfillment = 'pickup';
      state.pickupBranchId = 'vostochny-dvor';
      persist(state);
      showToast('Выбран «Восточный двор» — ул. Декабристов, 45');
    }

    if (action === 'choose-gastro-delivery') {
      state.fulfillment = 'delivery';
      state.profile.address = 'ул. Декабристов, 45';
      persist(state);
      showToast('Адрес гастро-буфета сохранён');
    }

    if (action === 'scroll-filter') {
      filterScrollLockUntil = Date.now() + 900;
      setActiveFilter(button.dataset.filter, false);
      const target = document.getElementById(button.dataset.target);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    if (action === 'scroll-banquet-filter') {
      banquetActiveFilter = button.dataset.filter;
      document.querySelectorAll('.banquet-filter-wrap .filter-chip').forEach((chip) => chip.classList.toggle('active', chip.dataset.filter === banquetActiveFilter));
      const target = document.getElementById(button.dataset.target);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    if (action === 'open-main-item') {
      const item = (state.mainMenu[button.dataset.category] || [])[Number(button.dataset.index)];
      if (item) {
        mainItemContext = mainMenuDish(button.dataset.category, item);
        openModal('main-item');
      }
    }

    if (action === 'add-main-menu') {
      event.stopPropagation();
      const item = (state.mainMenu[button.dataset.category] || [])[Number(button.dataset.index)];
      if (item) addToCart(mainMenuDish(button.dataset.category, item));
    }

    if (action === 'add-main-modal') {
      event.stopPropagation();
      if (mainItemContext) addToCart(mainItemContext);
      closeModal();
    }

    if (action === 'add-dish') {
      const dish = S.getDish(button.dataset.id);
      if (!dish) return;
      if (!S.isAvailable(state, dish.id)) {
        showToast('Это блюдо закончилось', true);
        return;
      }
      addToCart(dish);
    }

    if (action === 'card-qty') {
      changeMenuDishQty(button.dataset.id, Number(button.dataset.delta));
    }

    if (action === 'banquet-qty') {
      changeBanquetQty(button.dataset.id, Number(button.dataset.delta));
    }

    if (action === 'edit-menu-qty') {
      editingMenuDishId = button.dataset.id;
      renderView();
      const input = Array.from(document.querySelectorAll('[data-menu-dish-qty-input]')).find((field) => field.dataset.id === button.dataset.id);
      if (input) { input.focus(); input.select(); }
    }

    if (action === 'edit-banquet-qty') {
      editingBanquetDishId = button.dataset.id;
      renderView();
      const input = Array.from(document.querySelectorAll('[data-banquet-dish-qty-input], [data-banquet-qty-input]')).find((field) => field.dataset.id === button.dataset.id);
      if (input) { input.focus(); input.select(); }
    }

    if (action === 'banquet-cart-remove') {
      delete banquetQuantities[button.dataset.id];
      state.banquetCart = { ...banquetQuantities };
      persist(state);
    }

    if (action === 'scroll-banquet-form') {
      document.getElementById('banquet-form').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    if (action === 'gastro-menu-day') {
      gastroMenuDay = button.dataset.day;
      renderView();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    if (action === 'scroll-gastro-category') {
      gastroMenuCategory = button.dataset.category;
      document.querySelectorAll('.gastro-menu-categories .filter-chip').forEach((chip) => chip.classList.toggle('active', chip.dataset.category === gastroMenuCategory));
      const target = document.getElementById(button.dataset.target);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    if (action === 'open-gastro-item') {
      const dish = gastroMenuItemDish(button.dataset.day, button.dataset.category, Number(button.dataset.index));
      if (dish) {
        gastroItemContext = dish;
        openModal('gastro-item');
      }
    }

    if (action === 'add-gastro-menu') {
      event.stopPropagation();
      const dish = gastroMenuItemDish(button.dataset.day, button.dataset.category, Number(button.dataset.index));
      if (dish) addToCart(dish, { source: 'gastro', type: button.dataset.category, date: S.dateKey(), time: nowTime() });
    }

    if (action === 'add-gastro-modal') {
      event.stopPropagation();
      if (gastroItemContext) addToCart(gastroItemContext, { source: 'gastro', type: gastroItemContext.category, date: S.dateKey(), time: nowTime() });
      closeModal();
    }

    if (action === 'gastro-slot') {
      gastroActiveSlot = button.dataset.slot === 'lunch' ? 'lunch' : 'breakfast';
      renderView();
    }

    if (action === 'add-gastro') handleGastroAdd(button.dataset.id, button.dataset.type, button.dataset.date);

    if (action === 'week-prev') {
      weekOffset = Math.max(-1, weekOffset - 1);
      selectedDate = weekDates()[0];
      renderView();
    }

    if (action === 'week-next') {
      weekOffset = Math.min(8, weekOffset + 1);
      selectedDate = weekDates()[0];
      renderView();
    }

    if (action === 'select-day') {
      selectedDate = button.dataset.date;
      renderView();
    }

    if (action === 'schedule-date') {
      scheduleContext.date = button.dataset.date;
      scheduleContext.time = '';
      renderModal();
    }

    if (action === 'schedule-time') {
      scheduleContext.time = button.dataset.time;
      renderModal();
    }

    if (action === 'confirm-schedule') {
      if (!scheduleContext || !scheduleContext.time) {
        showToast('Выберите время', true);
        return;
      }
      const dish = S.getDish(scheduleContext.dishId);
      if (!dish || !S.isAvailable(state, dish.id)) {
        showToast('Это блюдо закончилось', true);
        closeModal();
        return;
      }
      const context = { ...scheduleContext };
      addToCart(dish, { source: 'gastro', type: context.type, date: context.date, time: context.time });
      closeModal();
    }

    if (action === 'qty-change') {
      const item = state.cart.find((entry) => entry.key === button.dataset.key);
      if (!item) return;
      item.qty += Number(button.dataset.delta);
      if (item.qty <= 0) state.cart = state.cart.filter((entry) => entry.key !== item.key);
      persist(state);
    }

    if (action === 'edit-cart-qty') {
      editingCartKey = button.dataset.key;
      renderView();
      const input = document.querySelector(`[data-cart-qty-input][data-key="${CSS.escape(button.dataset.key)}"]`);
      if (input) {
        input.focus();
        input.select();
      }
    }

    if (action === 'remove-cart') {
      state.cart = state.cart.filter((entry) => entry.key !== button.dataset.key);
      persist(state);
      showToast('Блюдо удалено из корзины');
    }

    if (action === 'checkout') {
      if (state.cart.length) openModal('checkout');
    }

    if (action === 'close-modal') closeModal();

    if (action === 'go-menu') window.location.hash = 'menu';

    if (action === 'view-order-status' || action === 'open-order-status') {
      if (!state.lastOrderId) return;
      const id = state.lastOrderId;
      closeModal();
      orderDetailId = id;
      openModal('order-details');
    }
  });

  document.addEventListener('submit', (event) => {
    if (event.target.id === 'checkout-form') {
      event.preventDefault();
      completeCheckout(event.target);
    }
    if (event.target.id === 'banquet-form') {
      event.preventDefault();
      submitBanquet(event.target);
    }
    if (event.target.id === 'profile-form') {
      event.preventDefault();
      const data = new FormData(event.target);
      state.profile = {
        ...state.profile,
        name: String(data.get('name') || '').trim(),
        phone: String(data.get('phone') || '').trim(),
        address: String(data.get('address') || '').trim(),
        email: String(data.get('email') || '').trim(),
        birthday: String(data.get('birthday') || '')
      };
      persist(state);
      showToast('Данные сохранены');
    }
  });

  document.addEventListener('input', (event) => {
    if (event.target.id === 'banquet-guests') {
      const value = Number(event.target.value);
      if (value > 60) {
        event.target.value = '60';
        showToast('Максимальное количество гостей — 60', true);
      }
    }
    if (event.target.closest('#banquet-form')) updateBanquetEstimate();
  });

  document.addEventListener('change', (event) => {
    if (event.target.matches('[data-menu-dish-qty-input]')) {
      const item = state.cart.find((entry) => entry.id === event.target.dataset.id && entry.source === 'menu');
      if (!item) return;
      item.qty = Math.min(99, Math.max(1, Number(event.target.value) || 1));
      editingMenuDishId = null;
      persist(state);
      return;
    }
    if (event.target.matches('[data-banquet-dish-qty-input], [data-banquet-qty-input]')) {
      const id = event.target.dataset.id;
      const quantity = Math.min(99, Math.max(1, Number(event.target.value) || 1));
      banquetQuantities[id] = quantity;
      state.banquetCart = { ...banquetQuantities };
      editingBanquetDishId = null;
      persist(state);
      return;
    }
    if (event.target.id === 'banquet-guests' && Number(event.target.value) > 60) {
      event.target.value = '60';
      showToast('Максимальное количество гостей — 60', true);
    }
    if (event.target.matches('[data-cart-qty-input]')) {
      const item = state.cart.find((entry) => entry.key === event.target.dataset.key);
      if (!item) return;
      const quantity = Math.min(99, Math.max(1, Number(event.target.value) || 1));
      item.qty = quantity;
      editingCartKey = null;
      persist(state);
      return;
    }
    if (event.target.closest('#banquet-form')) updateBanquetEstimate();
    if (event.target.id === 'pickup-branch') {
      state.pickupBranchId = event.target.value;
      persist(state);
      showToast(`Самовывоз: ${selectedBranch().name}`);
    }
    if (event.target.id === 'delivery-address') {
      state.profile.address = event.target.value.trim();
      persist(state);
      if (state.profile.address) showToast('Адрес доставки сохранён');
    }
    if (event.target.classList.contains('notification-toggle')) {
      state.profile.notifications[event.target.dataset.key] = event.target.checked;
      persist(state);
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && activeModal) closeModal();
    if (event.key === 'Enter' && event.target.matches('[data-cart-qty-input], [data-menu-dish-qty-input], [data-banquet-dish-qty-input], [data-banquet-qty-input]')) {
      event.preventDefault();
      event.target.blur();
    }
    if (event.key === 'Enter' && event.target.matches('[data-action="open-gastro-item"]')) {
      event.preventDefault();
      event.target.click();
    }
    if (event.key === 'Enter' && event.target.matches('[data-action="open-main-item"]')) {
      event.preventDefault();
      event.target.click();
    }
  });

  window.addEventListener('hashchange', () => {
    const nextPage = getPageFromHash();
    const changed = nextPage !== currentPage;
    currentPage = nextPage;
    editingCartKey = null;
    editingMenuDishId = null;
    editingBanquetDishId = null;
    closeModal();
    renderView();
    if (currentPage === 'gastro' && !gastroAddressSelected()) {
      showToast('Гастро-буфет доступен только по адресу: ул. Декабристов, 45', true);
    }
    if (changed) window.scrollTo({ top: 0, behavior: 'instant' });
  });

  S.subscribe(() => {
    const next = S.loadState();
    const stockChanged = stockSignature(next) !== lastStockSignature;
    state = next;
    banquetQuantities = { ...(state.banquetCart || {}) };
    lastStockSignature = stockSignature(state);
    renderView();
    if (activeModal === 'schedule') {
      if (!scheduleContext || !S.isAvailable(state, scheduleContext.dishId)) {
        closeModal();
        showToast('Блюдо только что закончилось', true);
      } else {
        renderModal();
      }
    }
    if (activeModal === 'order-details') {
      const order = state.orders.find((item) => item.id === orderDetailId);
      if (!order || order.status === 'done' || order.status === 'cancelled') closeModal();
      else renderModal();
    }
    if (stockChanged && !suppressStockToast) showToast('Наличие блюд обновлено');
  });

  renderView();
})();
