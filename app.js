(function () {
  'use strict';

  const D = window.LagmanichData;
  const S = window.LagmanichStore;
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
  let orderDetailId = null;
  let suppressStockToast = false;
  let lastStockSignature = stockSignature(state);

  const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  const MONTHS_NOMINATIVE = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
  const WEEKDAYS_SHORT = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
  const WEEKDAYS_FULL = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'];
  const STATUS_LABELS = { new: 'Новый', cooking: 'Готовится', ready: 'Готов', done: 'Выдан', cancelled: 'Отменён' };
  const TYPE_LABELS = { breakfast: 'Завтрак', lunch: 'Обед' };
  const TYPE_WINDOWS = { breakfast: { start: '09:00', end: '11:00' }, lunch: { start: '11:00', end: '17:00' } };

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
    return `<img class="${className}" src="${esc(dish.image)}" alt="${esc(dish.name)}" loading="lazy" onerror="this.onerror=null;this.src=window.__lagmanichFallback">`;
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

  function fulfillmentLabel() {
    return state.fulfillment === 'delivery' ? 'Доставка' : 'Самовывоз';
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
    view.innerHTML = (renderers[currentPage] || renderMenu)();
    renderNav();
    const titles = { menu: 'Меню', gastro: 'Гастро-буфет', banquet: 'Банкет', cart: 'Корзина', profile: 'Профиль' };
    document.title = `${titles[currentPage]} — Лагманыч`;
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
            <button class="add-button" type="button" data-action="add-dish" data-id="${esc(dish.id)}" aria-label="${available ? `Добавить ${esc(dish.name)} в корзину` : `${esc(dish.name)} закончилось`}" ${available ? '' : 'disabled'}>${icon('plus')}</button>
          </div>
        </div>
      </article>`;
  }

  function renderMenu() {
    const allMenuDishes = [...D.dishes, ...D.semiFinished];
    const firstWithTag = (tag) => allMenuDishes.find((dish) => (dish.tags || []).includes(tag));
    const filters = [
      { id: 'all', label: 'Всё меню', target: 'menu-top' },
      ...D.categories.map((category) => ({ id: category.id, label: category.title, target: `category-${category.id}` })),
      { id: 'beef', label: 'С говядиной', target: `dish-${(firstWithTag('С говядиной') || {}).id || 'lagman-classic'}`, feature: 'С говядиной' },
      { id: 'lamb', label: 'С бараниной', target: `dish-${(firstWithTag('С бараниной') || {}).id || 'lagman-lamb'}`, feature: 'С бараниной' },
      { id: 'spicy', label: 'Острое', target: `dish-${(firstWithTag('Острое') || {}).id || 'lagman-beef'}`, feature: 'Острое' }
    ];
    const sections = D.categories.map((category) => {
      const items = D.dishes.filter((dish) => dish.category === category.id);
      return `
        <section class="dish-section" id="category-${category.id}" data-category="${category.id}">
          <div class="section-heading">
            <div><h2>${esc(category.title)}</h2><p>${esc(category.subtitle)}</p></div>
            <span class="count">${S.pad(items.length)}</span>
          </div>
          <div class="dish-grid">${items.map(renderDishCard).join('')}</div>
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
            <span>${icon('repeat')} Доступно всегда</span>
          </div>
          <div class="fulfillment-options">
            <button class="fulfillment-option${state.fulfillment === 'pickup' ? ' active' : ''}" type="button" data-action="set-fulfillment" data-mode="pickup" aria-pressed="${state.fulfillment === 'pickup'}">
              ${icon('bag')}<span>Самовывоз<small>Из кафе</small></span>
            </button>
            <button class="fulfillment-option${state.fulfillment === 'delivery' ? ' active' : ''}" type="button" data-action="set-fulfillment" data-mode="delivery" aria-pressed="${state.fulfillment === 'delivery'}">
              ${icon('bike')}<span>Доставка<small>По адресу</small></span>
            </button>
          </div>
        </div>
      </div>

      <div class="filter-wrap">
        <div class="filter-rail" role="navigation" aria-label="Навигатор по меню">
          ${filters.map((filter) => `<button class="filter-chip${activeFilter === filter.id ? ' active' : ''}" type="button" data-action="scroll-filter" data-filter="${filter.id}" data-target="${filter.target}">${esc(filter.label)}</button>`).join('')}
        </div>
      </div>

      ${sections}

      <section class="prep-section wood-card" id="category-zagotovki">
        <div class="prep-heading">
          <span class="prep-icon">${icon('home')}</span>
          <div><h2>Заготовки</h2><p>Полуфабрикаты · доступны всегда для покупки домой</p></div>
        </div>
        <div class="dish-grid">${D.semiFinished.map(renderDishCard).join('')}</div>
      </section>

      <div class="menu-footnote">${icon('fire')} Готовим после вашего заказа — так вкуснее</div>`;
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

  function renderGastro() {
    const dates = weekDates();
    if (!dates.includes(selectedDate)) selectedDate = dates[0];
    const dayMenu = S.getDayMenu(state, selectedDate);
    return `
      <div class="page-intro">
        <div class="eyebrow">Дни недели</div>
        <h1>Гастро-буфет</h1>
        <p class="page-subtitle">Меню повторяется каждую неделю · выберите день</p>
      </div>

      <div class="week-card wood-card">
        <div class="week-toolbar">
          <div><strong>${weekRange()}</strong><span>${selectedDate === S.dateKey() ? 'Текущая неделя' : 'Расписание недели'}</span></div>
          <div class="week-arrows">
            <button class="icon-button" type="button" data-action="week-prev" aria-label="Предыдущая неделя">${icon('chevron-left')}</button>
            <button class="icon-button" type="button" data-action="week-next" aria-label="Следующая неделя">${icon('chevron-right')}</button>
          </div>
        </div>
        <div class="week-strip">
          ${dates.map((key) => {
            const parts = dateParts(key);
            return `<button class="day-button${key === selectedDate ? ' active' : ''}${key === S.dateKey() ? ' is-today' : ''}" type="button" data-action="select-day" data-date="${key}" aria-pressed="${key === selectedDate}"><small>${WEEKDAYS_SHORT[parts.weekday]}</small><b>${parts.day}</b><em></em></button>`;
          }).join('')}
        </div>
      </div>

      <div class="info-banner">
        ${icon('repeat')}
        <div><strong>${formatLongDate(selectedDate)}${dayMenu.hasOverride ? ' · изменённое меню' : ''}</strong><p>Завтраки — 09:00–11:00. Обеды и основное меню — 11:00–17:00. Вне интервала доступен предзаказ на подходящее время.</p></div>
      </div>

      <div class="gastro-slot">
        <div class="slot-heading"><h2>Завтраки</h2><span>09:00 — 11:00</span></div>
        <div class="gastro-list">${dayMenu.breakfast.map((id) => renderGastroCard(id, 'breakfast', selectedDate)).join('')}</div>
      </div>
      <div class="gastro-slot">
        <div class="slot-heading"><h2>Обеды</h2><span>11:00 — 17:00</span></div>
        <div class="gastro-list">${dayMenu.lunch.map((id) => renderGastroCard(id, 'lunch', selectedDate)).join('')}</div>
      </div>

      <div class="menu-footnote">${icon('info')} Каждый понедельник — одинаковое циклическое меню</div>`;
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
      const dish = S.getDish(item.id);
      if (!dish) return '';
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
                <span>${item.qty}</span>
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
            ${state.fulfillment === 'delivery' ? `<div class="form-field full"><label for="checkout-address">Адрес доставки</label><input id="checkout-address" name="address" required autocomplete="street-address" placeholder="Улица, дом, квартира"></div>` : ''}
            <div class="form-field full"><label for="checkout-comment">Комментарий</label><textarea id="checkout-comment" name="comment" placeholder="Домофон, пожелания к блюдам"></textarea></div>
          </div>
          <p class="form-note">Если в корзине блюда на разные даты или время, мы оформим отдельные заказы для каждого интервала.</p>
          <button class="primary-button full-width" type="submit" style="margin-top:15px">Подтвердить заказ ${icon('check')}</button>
        </form>
      </div>`;
  }

  function renderSuccessModal(orderIds) {
    return `
      <div class="modal-header"><h2>Заказ принят</h2><button class="modal-close" type="button" data-action="close-modal" aria-label="Закрыть">${icon('x')}</button></div>
      <div class="modal-body success-content">
        <div class="success-mark">${icon('check')}</div>
        <h3>Спасибо!</h3>
        <p>${Array.isArray(orderIds) ? `Номер${orderIds.length > 1 ? 'а заказов' : ' заказа'}: <strong>${esc(orderIds.join(', '))}</strong>` : `Заявка <strong>${esc(orderIds)}</strong> принята`}<br>Мы свяжемся с вами для подтверждения.</p>
        <button class="primary-button full-width" type="button" data-action="success-profile" style="margin-top:14px">${Array.isArray(orderIds) ? 'К истории заказов' : 'Готово'} ${icon('arrow-right')}</button>
      </div>`;
  }

  function renderBanquet() {
    const tomorrow = S.keyForOffset(1);
    const defaultDate = S.keyForOffset(7);
    return `
      <div class="page-intro"><div class="eyebrow">Ваш праздник</div><h1>Банкет</h1><p class="page-subtitle">Собраем меню и сервировку под ваше мероприятие</p></div>
      <div class="info-banner">${icon('sparkles')}<div><strong>От 10 гостей</strong><p>Оставьте заявку, и администратор свяжется с вами, уточнит детали и подтвердит бронирование.</p></div></div>
      <form class="form-card wood-card" id="banquet-form">
        <h2 class="form-section-title">${icon('calendar')} Дата и гости</h2>
        <div class="form-grid">
          <div class="form-field"><label for="banquet-date">Дата мероприятия</label><input id="banquet-date" name="date" type="date" min="${tomorrow}" required value="${defaultDate}"></div>
          <div class="form-field"><label for="banquet-time">Время</label><input id="banquet-time" name="time" type="time" min="10:00" max="23:00" required value="18:00"></div>
          <div class="form-field full"><label for="banquet-guests">Количество гостей</label><input id="banquet-guests" name="guests" type="number" min="10" max="150" required value="30"></div>
        </div>
        <div class="form-divider"></div>
        <h2 class="form-section-title">${icon('utensils')} Банкетное меню</h2>
        <div class="banquet-dishes">
          ${D.banquetDishes.map((dish) => `
            <label class="banquet-dish">
              <input type="checkbox" name="dishes" value="${dish.id}">
              <span class="check-mark">${icon('check')}</span>
              ${foodImage(dish)}
              <span><strong>${esc(dish.name)}</strong><small>${esc(dish.portion)} · на гостя</small></span>
              <span class="price">${S.money(dish.price)}</span>
            </label>`).join('')}
        </div>
        <div class="summary-row total" style="margin-top:13px"><span>Ориентировочно</span><strong id="banquet-estimate">0 ₽</strong></div>
        <div class="form-divider"></div>
        <h2 class="form-section-title">${icon('phone')} Контакты</h2>
        <div class="form-grid">
          <div class="form-field"><label for="banquet-name">Ваше имя</label><input id="banquet-name" name="name" required autocomplete="name" placeholder="Имя" value="${esc(state.profile.name || '')}"></div>
          <div class="form-field"><label for="banquet-phone">Телефон</label><input id="banquet-phone" name="phone" type="tel" required autocomplete="tel" placeholder="+7 999 000-00-00" value="${esc(state.profile.phone || '')}"></div>
          <div class="form-field full"><label for="banquet-comment">Пожелания</label><textarea id="banquet-comment" name="comment" placeholder="Повод, сервировка, алкоголь, особые пожелания"></textarea></div>
        </div>
        <button class="primary-button full-width" type="submit" style="margin-top:17px">Отправить заявку ${icon('arrow-right')}</button>
        <p class="form-note">Отправка заявки не обязывает к оплате. Стоимость и меню подтвердит администратор.</p>
      </form>`;
  }

  function updateBanquetEstimate() {
    const form = document.getElementById('banquet-form');
    const estimate = document.getElementById('banquet-estimate');
    if (!form || !estimate) return;
    const guests = Math.max(0, Number(form.elements.guests.value) || 0);
    const selected = Array.from(form.querySelectorAll('input[name="dishes"]:checked')).map((input) => input.value);
    const perGuest = selected.reduce((sum, id) => sum + ((S.getDish(id) || {}).price || 0), 0);
    estimate.textContent = `${S.money(perGuest * guests)} · ${guests} ${plural(guests, ['гость', 'гостя', 'гостей'])}`;
  }

  function renderProfile() {
    const profile = state.profile;
    const initials = (profile.name || 'Гость').split(/\s+/).slice(0, 2).map((part) => part[0] || '').join('').toUpperCase();
    const orders = [...state.orders].sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`));
    const history = orders.length ? orders.map((order) => `
      <article class="history-card">
        <div class="history-top"><strong>${esc(order.id)}</strong><span class="status-pill">${STATUS_LABELS[order.status] || order.status}</span></div>
        <p>${formatDate(order.date, true)} · ${esc(order.time)} · ${order.fulfillment === 'delivery' ? 'Доставка' : 'Самовывоз'}</p>
        <p>${order.items.map((item) => `${esc((S.getDish(item.id) || {}).name || 'Блюдо')} × ${item.qty}`).join(', ')}</p>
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
    return `
      <div class="modal-header"><h2>${esc(order.id)}</h2><button class="modal-close" type="button" data-action="close-modal" aria-label="Закрыть">${icon('x')}</button></div>
      <div class="modal-body">
        <p class="modal-description">${formatDate(order.date, true)} · ${esc(order.time)} · ${STATUS_LABELS[order.status] || order.status}</p>
        <div class="cart-list">${order.items.map((item) => {
          const dish = S.getDish(item.id) || { name: 'Блюдо', image: '', price: item.price };
          return `<div class="summary-row"><span>${esc(dish.name)} × ${item.qty}</span><strong>${S.money(item.price * item.qty)}</strong></div>`;
        }).join('')}</div>
        <div class="summary-row total"><span>Итого</span><strong>${S.money(order.total)}</strong></div>
      </div>`;
  }

  function renderModal() {
    if (!activeModal) return;
    let content = '';
    if (activeModal === 'schedule') content = renderScheduleModal();
    if (activeModal === 'checkout') content = renderCheckoutModal();
    if (activeModal === 'success') content = renderSuccessModal(successOrderIds);
    if (activeModal === 'order-details') content = renderOrderDetailsModal();
    modalRoot.innerHTML = content ? `<div class="modal-backdrop"><div class="modal-sheet" role="dialog" aria-modal="true">${content}</div></div>` : '';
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
      state.cart.push({ key, id: dish.id, qty: 1, price: dish.price, source, date, time, type });
    }
    persist(state);
    showToast(`${dish.name} — в корзине`);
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
        address: state.fulfillment === 'delivery' ? String(data.get('address') || '').trim() : '',
        comment: String(data.get('comment') || '').trim(),
        items: items.map((item) => ({ id: item.id, qty: item.qty, price: item.price })),
        total: items.reduce((sum, item) => sum + item.qty * item.price, 0),
        createdAt: new Date().toISOString()
      };
      newOrders.push(order);
    });

    state.orders = [...newOrders, ...state.orders];
    state.cart = [];
    state.profile.name = name;
    state.profile.phone = phone;
    persist(state);
    successOrderIds = newOrders.map((order) => order.id);
    openModal('success');
  }

  function submitBanquet(form) {
    const data = new FormData(form);
    const selected = data.getAll('dishes');
    const guests = Number(data.get('guests'));
    const date = String(data.get('date') || '');
    const phone = String(data.get('phone') || '').trim();
    const name = String(data.get('name') || '').trim();
    if (!date || date < S.keyForOffset(1)) {
      showToast('Выберите дату не раньше завтрашнего дня', true);
      return;
    }
    if (!selected.length) {
      showToast('Выберите хотя бы одно блюдо', true);
      return;
    }
    if (!name || phone.replace(/\D/g, '').length < 10) {
      showToast('Проверьте имя и телефон', true);
      return;
    }
    if (guests < 10 || guests > 150) {
      showToast('Банкеты доступны от 10 до 150 гостей', true);
      return;
    }
    const requestId = `БК-${String(Date.now()).slice(-5)}`;
    const perGuest = selected.reduce((sum, id) => sum + ((S.getDish(id) || {}).price || 0), 0);
    state.banquetRequests.push({
      id: requestId,
      date,
      time: String(data.get('time') || ''),
      guests,
      customer: name,
      phone,
      comment: String(data.get('comment') || '').trim(),
      dishIds: selected,
      total: perGuest * guests,
      status: 'new',
      createdAt: new Date().toISOString()
    });
    state.profile.name = name;
    state.profile.phone = phone;
    persist(state);
    form.reset();
    document.getElementById('banquet-date').value = S.keyForOffset(7);
    document.getElementById('banquet-time').value = '18:00';
    document.getElementById('banquet-guests').value = '30';
    updateBanquetEstimate();
    successOrderIds = requestId;
    openModal('success');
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
      showToast(state.fulfillment === 'delivery' ? 'Доставка по адресу' : 'Самовывоз из кафе');
    }

    if (action === 'scroll-filter') {
      activeFilter = button.dataset.filter;
      document.querySelectorAll('.filter-chip').forEach((chip) => chip.classList.toggle('active', chip.dataset.filter === activeFilter));
      const target = document.getElementById(button.dataset.target);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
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

    if (action === 'success-profile') {
      closeModal();
      window.location.hash = 'profile';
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
        email: String(data.get('email') || '').trim(),
        birthday: String(data.get('birthday') || '')
      };
      persist(state);
      showToast('Данные сохранены');
    }
  });

  document.addEventListener('input', (event) => {
    if (event.target.closest('#banquet-form')) updateBanquetEstimate();
  });

  document.addEventListener('change', (event) => {
    if (event.target.closest('#banquet-form')) updateBanquetEstimate();
    if (event.target.classList.contains('notification-toggle')) {
      state.profile.notifications[event.target.dataset.key] = event.target.checked;
      persist(state);
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && activeModal) closeModal();
  });

  window.addEventListener('hashchange', () => {
    const nextPage = getPageFromHash();
    const changed = nextPage !== currentPage;
    currentPage = nextPage;
    closeModal();
    renderView();
    if (changed) window.scrollTo({ top: 0, behavior: 'instant' });
  });

  S.subscribe(() => {
    const next = S.loadState();
    const stockChanged = stockSignature(next) !== lastStockSignature;
    state = next;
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
    if (stockChanged && !suppressStockToast) showToast('Наличие блюд обновлено');
  });

  renderView();
})();
