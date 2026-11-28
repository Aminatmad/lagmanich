(function () {
  'use strict';

  const Data = window.LagmanichData;
  const Store = window.LagmanichStore;

  if (!Data || !Store) {
    document.getElementById('main-content').innerHTML = '<div class="panel empty-state"><h2>Не удалось загрузить данные</h2><p>Обновите страницу и убедитесь, что файл data.js доступен.</p></div>';
    return;
  }

  const $ = (id) => document.getElementById(id);
  const dom = {
    pageTitle: $('page-title'),
    pageDescription: $('page-description'),
    currentDate: $('current-date'),
    currentTime: $('current-time'),
    currentAdminName: $('current-admin-name'),
    currentAdminRole: $('current-admin-role'),
    currentAdminAvatar: $('current-admin-avatar'),
    adminSwitch: $('admin-switch'),
    accessNotice: $('access-notice'),
    adminMainMenuButton: $('admin-add-main-menu'),
    adminMenuChips: $('admin-menu-chips'),
    adminMenuSections: $('admin-menu-sections'),
    navOrdersCount: $('nav-orders-count'),
    navBanquetsCount: $('nav-banquets-count'),
    stockStats: $('stock-stats'),
    stockSearch: $('stock-search'),
    stockGrid: $('stock-grid'),
    stockEmpty: $('stock-empty'),
    stockResultsCount: $('stock-results-count'),
    buffetStats: $('buffet-stats'),
    weekEditor: $('week-editor'),
    weeklyForm: $('weekly-form'),
    overrideDate: $('override-date'),
    overrideFields: $('override-fields'),
    overrideForm: $('override-form'),
    removeOverride: $('remove-override'),
    weekSummaryBody: $('week-summary-body'),
    weekSummaryRange: $('week-summary-range'),
    ordersStats: $('orders-stats'),
    ordersSearch: $('orders-search'),
    ordersGroups: $('orders-groups'),
    ordersEmpty: $('orders-empty'),
    ordersEmptyCopy: $('orders-empty-copy'),
    ordersResultsCount: $('orders-results-count'),
    refreshOrders: $('refresh-orders'),
    resetOrderKpi: $('reset-order-kpi'),
    banquetStats: $('banquet-stats'),
    banquetRequestList: $('banquet-request-list'),
    banquetEmpty: $('banquet-empty'),
    banquetResultsCount: $('banquet-results-count'),
    adminsStats: $('admins-stats'),
    adminList: $('admin-list'),
    addAdminForm: $('add-admin-form'),
    newAdminName: $('new-admin-name'),
    newAdminPhone: $('new-admin-phone'),
    newAdminRole: $('new-admin-role'),
    adminModalRoot: $('admin-modal-root'),
    toastRegion: $('toast-region')
  };

  const DAYS = [
    { short: 'Пн', full: 'Понедельник', index: 1 },
    { short: 'Вт', full: 'Вторник', index: 2 },
    { short: 'Ср', full: 'Среда', index: 3 },
    { short: 'Чт', full: 'Четверг', index: 4 },
    { short: 'Пт', full: 'Пятница', index: 5 },
    { short: 'Сб', full: 'Суббота', index: 6 },
    { short: 'Вс', full: 'Воскресенье', index: 0 }
  ];

  const VIEW_META = {
    menu: {
      title: 'Управление меню',
      description: 'Добавляйте, редактируйте и удаляйте блюда основного меню.'
    },
    stock: {
      title: 'Наличие блюд',
      description: 'Управляйте доступностью меню — изменения сразу видны гостям.'
    },
    buffet: {
      title: 'Гастро-буфет',
      description: 'Собирайте недельный цикл и управляйте исключениями для отдельных дат.'
    },
    orders: {
      title: 'Заказы гостей',
      description: 'Следите за текущими заказами и предзаказами в реальном времени.'
    },
    banquets: {
      title: 'Банкеты',
      description: 'Заявки на банкеты с меню, порциями, гостями и длительностью.'
    },
    admins: {
      title: 'Администраторы',
      description: 'Управляйте составом команды, ролями и доступом к панели.'
    }
  };

  const STATUS = {
    new: { label: 'Новый', next: 'cooking', action: 'Принять в работу' },
    cooking: { label: 'Готовится', next: 'ready', action: 'Отметить готовым' },
    ready: { label: 'Готов', next: 'done', action: 'Завершить заказ' },
    done: { label: 'Выдан', next: null, action: '' }
  };

  const BANQUET_STATUS = {
    new: { label: 'Новая', next: 'confirmed', action: 'Подтвердить' },
    confirmed: { label: 'Подтверждена', next: 'done', action: 'Завершить' },
    done: { label: 'Завершена', next: null, action: '' }
  };

  const BUFFET_IDS = new Set(Data.buffetDishes.map((dish) => dish.id));
  const SLOT_GROUPS = [
    ...Data.categories.map((category) => ({
      label: category.title,
      dishes: Data.dishes.filter((dish) => dish.category === category.id)
    })),
    { label: 'Полуфабрикаты', dishes: Data.semiFinished },
    { label: 'Гастро-буфет', dishes: Data.buffetDishes }
  ];
  const SLOT_CATALOG = Array.from(new Map(
    SLOT_GROUPS.flatMap((group) => group.dishes).map((dish) => [dish.id, dish])
  ).values());
  const SLOT_DISH_IDS = new Set(SLOT_CATALOG.map((dish) => dish.id));
  const ui = {
    view: 'stock',
    adminMenuCategory: '',
    stockFilter: 'all',
    stockQuery: '',
    orderFilter: 'all',
    orderArchive: 'active',
    orderQuery: ''
  };

  let weeklyDraft = {};
  let overrideDraft = { breakfast: [], lunch: [] };
  let slotModalContext = null;
  let slotModalSelected = new Set();
  let slotModalQuery = '';
  let buffetActiveSlot = 'breakfast';
  let adminMainMenuModal = null;
  let adminMainMenuDelete = null;

  let state = Store.loadState();
  let lastStateSignature = JSON.stringify(state);

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function icon(name) {
    return `<svg class="icon" aria-hidden="true"><use href="#${name}"></use></svg>`;
  }

  function normalize(value) {
    return String(value == null ? '' : value).toLocaleLowerCase('ru-RU').trim();
  }

  function plural(number, forms) {
    const value = Math.abs(number) % 100;
    const last = value % 10;
    if (value > 10 && value < 20) return forms[2];
    if (last > 1 && last < 5) return forms[1];
    if (last === 1) return forms[0];
    return forms[2];
  }

  function initials(name) {
    const parts = String(name || 'Лагманыч').trim().split(/\s+/).filter(Boolean);
    return parts.slice(0, 2).map((part) => part.charAt(0).toLocaleUpperCase('ru-RU')).join('') || 'Л';
  }

  function money(value) {
    return Store.money(Number(value) || 0);
  }

  function formatDate(key, options) {
    const date = Store.fromKey(key);
    return new Intl.DateTimeFormat('ru-RU', options || { day: 'numeric', month: 'long' }).format(date);
  }

  function isValidDateKey(key) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key || '')) return false;
    const date = Store.fromKey(key);
    return !Number.isNaN(date.getTime()) && Store.dateKey(date) === key;
  }

  function currentAdmin() {
    return state.admins.find((admin) => admin.id === state.adminSession) || null;
  }

  function isOwner() {
    const admin = currentAdmin();
    return Boolean(admin && admin.role === 'owner');
  }

  function roleLabel(role) {
    return role === 'owner' ? 'Владелец' : 'Администратор';
  }

  function dishById(id) {
    return Store.getDish(id) || Data.allDishes.find((dish) => dish.id === id) || null;
  }

  function dishName(id) {
    const dish = dishById(id);
    return dish ? dish.name : 'Блюдо не найдено';
  }

  function categoryName(dish) {
    if (BUFFET_IDS.has(dish.id)) return 'Гастро-буфет';
    if (dish.category === 'zagotovki' || dish.id.startsWith('semi-')) return 'Полуфабрикаты';
    const category = Data.categories.find((item) => item.id === dish.category);
    return category ? category.title : 'Меню';
  }

  function slug(value) {
    return String(value || '').toLocaleLowerCase('ru-RU').replace(/[^a-zа-яё0-9]+/gi, '-').replace(/^-|-$/g, '');
  }

  function mainMenuImage(category) {
    if (category === 'Манты') return 'assets/food/manti.svg';
    if (category === 'Салаты') return 'assets/food/salad.svg';
    if (category === 'Фирменные блюда') return 'assets/food/plov.svg';
    return 'assets/food/lagman.svg';
  }

  function normalizeDishIds(value) {
    if (Array.isArray(value)) return value.filter(Boolean);
    return value ? [value] : [];
  }

  function recurringMenu(dayIndex) {
    const menu = (state.weeklyMenu && state.weeklyMenu[dayIndex]) || Data.weeklyMenu[dayIndex] || {};
    return {
      breakfast: normalizeDishIds(menu.breakfast),
      lunch: normalizeDishIds(menu.lunch)
    };
  }

  function dishNames(value) {
    return normalizeDishIds(value).map(dishName).join(', ') || 'Не выбрано';
  }

  function statsMarkup(items) {
    return items.map((item) => `
      <article class="stat-card">
        <span class="stat-icon">${icon(item.icon)}</span>
        <span class="stat-copy">
          <strong>${escapeHtml(item.value)}</strong>
          <span>${escapeHtml(item.label)}</span>
        </span>
      </article>
    `).join('');
  }

  function dishPhoto(dish, className) {
    return `
      <div class="${className || 'dish-photo'}">
        <span class="photo-fallback" aria-hidden="true">${escapeHtml(initials(dish.name))}</span>
        <img data-dish-image src="${escapeHtml(dish.image || '')}" alt="${escapeHtml(dish.name)}" loading="lazy" decoding="async">
      </div>
    `;
  }

  function persist(nextState, message, type) {
    try {
      Store.saveState(nextState);
      showToast(message, type || 'success');
      return true;
    } catch (error) {
      console.error('Lagmanich admin: state save failed', error);
      showToast('Не удалось сохранить изменения. Проверьте доступ к localStorage.', 'error');
      return false;
    }
  }

  function showToast(message, type) {
    const toastType = type || 'success';
    const toast = document.createElement('div');
    toast.className = `toast toast--${toastType}`;
    toast.setAttribute('role', toastType === 'error' ? 'alert' : 'status');
    toast.innerHTML = `
      ${icon(toastType === 'error' ? 'i-warning' : toastType === 'info' ? 'i-info' : 'i-check')}
      <span>${escapeHtml(message)}</span>
      <button class="toast-close" type="button" aria-label="Закрыть уведомление">${icon('i-close')}</button>
    `;
    dom.toastRegion.appendChild(toast);

    let timer = window.setTimeout(removeToast, toastType === 'error' ? 6000 : 4500);
    function removeToast() {
      window.clearTimeout(timer);
      if (!toast.isConnected) return;
      toast.classList.add('is-leaving');
      window.setTimeout(() => toast.remove(), 190);
    }
    toast.querySelector('.toast-close').addEventListener('click', removeToast);
  }

  function renderIdentity() {
    const admin = currentAdmin();
    const activeAdmins = state.admins.filter((item) => item.active);
    dom.currentAdminName.textContent = admin ? admin.name : 'Нет активного пользователя';
    dom.currentAdminAvatar.textContent = admin ? initials(admin.name) : '—';
    dom.currentAdminRole.textContent = admin ? roleLabel(admin.role) : 'Нет доступа';
    dom.currentAdminRole.classList.toggle('role-pill--owner', Boolean(admin && admin.role === 'owner'));

    dom.adminSwitch.innerHTML = activeAdmins.length
      ? activeAdmins.map((item) => `<option value="${escapeHtml(item.id)}">${escapeHtml(item.name)} · ${escapeHtml(roleLabel(item.role))}</option>`).join('')
      : '<option value="">Нет активных администраторов</option>';
    if (admin && admin.active) dom.adminSwitch.value = admin.id;
    dom.adminSwitch.disabled = activeAdmins.length === 0;

    const activeOrders = state.orders.filter((order) => order.status !== 'done').length;
    dom.navOrdersCount.textContent = String(activeOrders);
    dom.navOrdersCount.hidden = activeOrders === 0;
    const newBanquets = (state.banquetRequests || []).filter((request) => request.status !== 'done').length;
    dom.navBanquetsCount.textContent = String(newBanquets);
    dom.navBanquetsCount.hidden = newBanquets === 0;
  }

  function renderViewState() {
    const owner = isOwner();
    document.querySelectorAll('[data-owner-only]').forEach((element) => {
      element.hidden = !owner;
    });

    if (ui.view === 'admins' && !owner) ui.view = 'stock';

    document.querySelectorAll('.nav-item[data-view]').forEach((button) => {
      const active = button.dataset.view === ui.view;
      button.classList.toggle('is-active', active);
      if (active) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });

    document.querySelectorAll('.view').forEach((view) => {
      view.hidden = view.id !== `view-${ui.view}`;
      view.classList.toggle('is-active', view.id === `view-${ui.view}`);
    });

    const meta = VIEW_META[ui.view];
    dom.pageTitle.textContent = meta.title;
    dom.pageDescription.textContent = meta.description;
    dom.accessNotice.hidden = owner;
    document.title = `${meta.title} — Лагманыч`;
  }

  function setView(view) {
    if (view === 'admins' && !isOwner()) {
      showToast('Раздел доступен только владельцу.', 'error');
      return;
    }
    if (!VIEW_META[view]) return;
    ui.view = view;
    renderViewState();
    if (window.innerWidth <= 900) {
      window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
  }

  function renderAdminMainMenu() {
    const categories = Object.keys(state.mainMenu || {});
    if (!categories.includes(ui.adminMenuCategory)) ui.adminMenuCategory = categories[0] || '';
    dom.adminMenuChips.innerHTML = categories.map((category) => `
      <button class="admin-menu-chip${ui.adminMenuCategory === category ? ' is-active' : ''}" type="button" data-admin-menu-filter="${escapeHtml(category)}" data-target="admin-main-${slug(category)}">${escapeHtml(category)}</button>`).join('');
    dom.adminMenuSections.innerHTML = categories.map((category) => {
      const items = state.mainMenu[category] || [];
      return `
        <section class="admin-main-menu-section" id="admin-main-${slug(category)}">
          <div class="admin-main-menu-heading"><h2>${escapeHtml(category)}</h2><span>${items.length} ${plural(items.length, ['блюдо', 'блюда', 'блюд'])}</span></div>
          <div class="admin-main-menu-grid">
            ${items.map((item, index) => `
              <article class="admin-main-menu-card">
                ${dishPhoto({ name: item.name, image: item.image || mainMenuImage(category) }, 'admin-main-menu-photo')}
                <div class="admin-main-menu-copy">
                  <h3>${escapeHtml(item.name)}</h3>
                  <p>${escapeHtml(item.description || '')}</p>
                  <div class="admin-main-menu-meta"><span>${escapeHtml(item.weight)}</span><strong>${escapeHtml(item.price)}</strong></div>
                  <div class="admin-main-menu-actions">
                    <button class="admin-main-menu-edit" type="button" data-admin-main-menu-action="edit" data-category="${escapeHtml(category)}" data-index="${index}" aria-label="Редактировать ${escapeHtml(item.name)}">${icon('i-edit')}<span>Редактировать</span></button>
                    <button class="admin-main-menu-delete" type="button" data-admin-main-menu-action="delete" data-category="${escapeHtml(category)}" data-id="${escapeHtml(item.id)}" data-name="${escapeHtml(item.name)}" aria-label="Удалить ${escapeHtml(item.name)}">${icon('i-close')}</button>
                  </div>
                </div>
              </article>`).join('')}
          </div>
        </section>`;
    }).join('');
  }

  function closeAdminMainMenuModal() {
    adminMainMenuModal = null;
    adminMainMenuDelete = null;
    dom.adminModalRoot.innerHTML = '';
    document.body.style.overflow = '';
  }

  function renderAdminMainMenuModal() {
    if (adminMainMenuDelete) {
      dom.adminModalRoot.innerHTML = `
        <div class="admin-modal-backdrop">
          <div class="admin-modal-sheet admin-confirm-sheet" role="dialog" aria-modal="true">
            <header class="admin-modal-header"><div><p class="section-kicker">Удаление блюда</p><h2>Удалить «${escapeHtml(adminMainMenuDelete.name)}»?</h2></div><button class="admin-modal-close" type="button" data-admin-main-close aria-label="Закрыть">${icon('i-close')}</button></header>
            <div class="admin-modal-body"><p class="admin-confirm-copy">Блюдо исчезнет из клиентского меню. Это действие нельзя отменить.</p></div>
            <footer class="admin-modal-footer"><span></span><div><button class="button button--secondary" type="button" data-admin-main-close>Нет</button><button class="button button--primary" type="button" data-admin-main-delete-confirm>Да, удалить</button></div></footer>
          </div>
        </div>`;
      document.body.style.overflow = 'hidden';
      return;
    }
    if (!adminMainMenuModal) {
      dom.adminModalRoot.innerHTML = '';
      document.body.style.overflow = '';
      return;
    }
    const context = adminMainMenuModal;
    const categories = Object.keys(state.mainMenu || {});
    const item = context.item || { name: '', price: '', weight: '', description: '' };
    dom.adminModalRoot.innerHTML = `
      <div class="admin-modal-backdrop">
        <div class="admin-modal-sheet" role="dialog" aria-modal="true" aria-labelledby="admin-main-menu-title">
          <header class="admin-modal-header"><div><p class="section-kicker">Основное меню</p><h2 id="admin-main-menu-title">${context.mode === 'edit' ? 'Редактировать блюдо' : 'Добавить блюдо'}</h2></div><button class="admin-modal-close" type="button" data-admin-main-close aria-label="Закрыть">${icon('i-close')}</button></header>
          <form class="admin-main-menu-form" id="admin-main-menu-form">
            <div class="admin-modal-body">
              <div class="form-grid">
                <label class="field field--full"><span>Категория</span><select name="category" required>${categories.map((category) => `<option value="${escapeHtml(category)}" ${category === context.category ? 'selected' : ''}>${escapeHtml(category)}</option>`).join('')}</select></label>
                <label class="field field--full"><span>Название</span><input name="name" required maxlength="120" value="${escapeHtml(item.name)}" placeholder="Название блюда"></label>
                <label class="field"><span>Цена, ₽</span><input name="price" type="number" min="1" required value="${escapeHtml(String(item.price).replace(/\D/g, ''))}" placeholder="299"></label>
                <label class="field"><span>Вес</span><input name="weight" required maxlength="40" value="${escapeHtml(item.weight)}" placeholder="550 г"></label>
                <label class="field field--full"><span>Описание</span><textarea name="description" maxlength="500" placeholder="Состав и описание блюда">${escapeHtml(item.description || '')}</textarea></label>
              </div>
            </div>
            <footer class="admin-modal-footer"><span></span><div><button class="button button--secondary" type="button" data-admin-main-close>Отмена</button><button class="button button--primary" type="submit">Сохранить</button></div></footer>
          </form>
        </div>
      </div>`;
    document.body.style.overflow = 'hidden';
  }

  function openAdminMainMenuModal(mode, category, item) {
    adminMainMenuDelete = null;
    adminMainMenuModal = { mode, category, item: item ? { ...item } : null };
    renderAdminMainMenuModal();
  }

  function saveAdminMainMenuForm(form) {
    if (!adminMainMenuModal) return;
    const data = new FormData(form);
    const category = String(data.get('category') || '').trim();
    const name = String(data.get('name') || '').trim();
    const weight = String(data.get('weight') || '').trim();
    const description = String(data.get('description') || '').trim();
    const price = Number(data.get('price'));
    if (!category || !name || !weight || !Number.isFinite(price) || price <= 0) {
      showToast('Заполните название, цену, вес и категорию.', 'error');
      return;
    }
    const mainMenu = { ...state.mainMenu };
    const context = adminMainMenuModal;
    if (context.mode === 'edit' && context.item) {
      const originalCategory = context.category;
      const updated = { ...context.item, name, weight, description, price: `${price} ₽`, image: mainMenuImage(category) };
      mainMenu[originalCategory] = (mainMenu[originalCategory] || []).filter((item) => item.id !== context.item.id);
      if (originalCategory !== category) {
        mainMenu[category] = [...(mainMenu[category] || []), updated];
      } else {
        const index = (mainMenu[category] || []).findIndex((item) => item.id === context.item.id);
        if (index >= 0) mainMenu[category][index] = updated;
        else mainMenu[category].push(updated);
      }
    } else {
      const item = { id: `main-${Date.now()}`, name, weight, description, price: `${price} ₽`, image: mainMenuImage(category) };
      mainMenu[category] = [...(mainMenu[category] || []), item];
    }
    ui.adminMenuCategory = category;
    persist({ ...state, mainMenu }, context.mode === 'edit' ? 'Блюдо обновлено.' : 'Блюдо добавлено.');
    closeAdminMainMenuModal();
  }

  function openAdminMainMenuDelete(category, id, name) {
    adminMainMenuModal = null;
    adminMainMenuDelete = { category, id, name };
    renderAdminMainMenuModal();
  }

  function confirmAdminMainMenuDelete() {
    if (!adminMainMenuDelete) return;
    const { category, id } = adminMainMenuDelete;
    const mainMenu = { ...state.mainMenu, [category]: (state.mainMenu[category] || []).filter((item) => item.id !== id) };
    persist({ ...state, mainMenu }, 'Блюдо удалено.');
    closeAdminMainMenuModal();
  }

  function renderStock() {
    const query = normalize(ui.stockQuery);
    const dishes = Data.allDishes.filter((dish) => {
      const matchesFilter = ui.stockFilter === 'all' || BUFFET_IDS.has(dish.id);
      const haystack = normalize(`${dish.name} ${categoryName(dish)} ${(dish.tags || []).join(' ')}`);
      return matchesFilter && (!query || haystack.includes(query));
    });
    const available = Data.allDishes.filter((dish) => Store.isAvailable(state, dish.id)).length;
    const unavailable = Data.allDishes.length - available;

    dom.stockStats.innerHTML = statsMarkup([
      { icon: 'i-stock', value: Data.allDishes.length, label: 'позиций в меню' },
      { icon: 'i-check', value: available, label: 'доступно гостям' },
      { icon: 'i-warning', value: unavailable, label: 'сейчас закончилось' }
    ]);

    dom.stockResultsCount.textContent = `Показано ${dishes.length} из ${Data.allDishes.length} ${plural(Data.allDishes.length, ['блюдо', 'блюда', 'блюд'])}`;
    dom.stockGrid.hidden = dishes.length === 0;
    dom.stockEmpty.hidden = dishes.length !== 0;

    dom.stockGrid.innerHTML = dishes.map((dish) => {
      const isAvailable = Store.isAvailable(state, dish.id);
      const badge = !isAvailable ? 'Закончилось' : dish.badge;
      return `
        <article class="dish-card ${isAvailable ? '' : 'is-unavailable'}">
          ${dishPhoto(dish)}
          ${badge ? `<span class="stock-badge ${isAvailable ? '' : 'stock-badge--out'}">${escapeHtml(badge)}</span>` : ''}
          <div class="dish-body">
            <div class="dish-title-row">
              <h3>${escapeHtml(dish.name)}</h3>
              <span class="dish-price">${escapeHtml(money(dish.price))}</span>
            </div>
            <p class="dish-description">${escapeHtml(dish.description || '')}</p>
            <div class="dish-footer">
              <span class="availability-copy">
                <strong>${isAvailable ? 'В наличии' : 'Закончилось'}</strong>
                <small>${isAvailable ? 'Доступно для заказа' : 'Скрыто из меню'}</small>
              </span>
              <button class="switch" type="button" role="switch" aria-checked="${isAvailable}" aria-label="${escapeHtml(`${isAvailable ? 'Отметить как закончившееся' : 'Вернуть в наличие'}: ${dish.name}`)}" data-stock-id="${escapeHtml(dish.id)}">
                <span class="switch-track"><span class="switch-knob"></span></span>
              </button>
            </div>
          </div>
        </article>
      `;
    }).join('');
  }

  function toggleStock(id) {
    const dish = dishById(id);
    if (!dish) return;
    const available = Store.isAvailable(state, id);
    const nextState = {
      ...state,
      stock: { ...state.stock, [id]: !available }
    };
    persist(nextState, available ? `«${dish.name}» отмечено как закончившееся.` : `«${dish.name}» снова доступно для заказа.`);
  }

  function resetWeeklyDraft() {
    weeklyDraft = {};
    DAYS.forEach((day) => {
      const menu = recurringMenu(day.index);
      weeklyDraft[day.index] = {
        breakfast: [...menu.breakfast],
        lunch: [...menu.lunch]
      };
    });
  }

  function resetOverrideDraft() {
    const key = dom.overrideDate.value;
    const override = (state.overrides && state.overrides[key]) || {};
    overrideDraft = {
      breakfast: normalizeDishIds(override.breakfast),
      lunch: normalizeDishIds(override.lunch)
    };
  }

  function slotTarget(context) {
    if (!context) return null;
    return context.scope === 'week' ? weeklyDraft[context.dayIndex] : overrideDraft;
  }

  function slotModalListMarkup() {
    if (!slotModalContext) return '';
    const target = slotTarget(slotModalContext);
    const selected = target ? target[slotModalContext.slot] || [] : [];
    const query = normalize(slotModalQuery);
    const available = SLOT_CATALOG.filter((dish) => !selected.includes(dish.id));
    const filtered = available.filter((dish) => !query || normalize(`${dish.name} ${categoryName(dish)} ${(dish.tags || []).join(' ')}`).includes(query));
    if (!filtered.length) return '<p class="slot-modal-empty">Ничего не найдено или все блюда уже добавлены.</p>';
    return SLOT_GROUPS.map((group) => {
      const dishes = filtered.filter((dish) => group.dishes.some((item) => item.id === dish.id));
      if (!dishes.length) return '';
      return `
        <section class="slot-modal-group">
          <h3>${escapeHtml(group.label)}</h3>
          <div class="slot-modal-grid">
            ${dishes.map((dish) => `
              <label class="slot-modal-dish">
                <input type="checkbox" value="${escapeHtml(dish.id)}" data-slot-modal-dish ${slotModalSelected.has(dish.id) ? 'checked' : ''}>
                <span class="check-mark">${icon('i-check')}</span>
                ${dishPhoto(dish, 'slot-modal-photo')}
                <span class="slot-modal-dish-copy"><strong>${escapeHtml(dish.name)}</strong><small>${escapeHtml(money(dish.price))}</small></span>
              </label>`).join('')}
          </div>
        </section>`;
    }).join('');
  }

  function updateSlotModalFooter() {
    const button = document.querySelector('[data-slot-modal-save]');
    const counter = document.getElementById('slot-modal-selected-count');
    if (button) {
      button.disabled = slotModalSelected.size === 0;
      button.innerHTML = `${icon('i-plus')} Добавить выбранные (${slotModalSelected.size})`;
    }
    if (counter) counter.textContent = `Выбрано: ${slotModalSelected.size}`;
  }

  function renderSlotModal() {
    if (!slotModalContext) {
      dom.adminModalRoot.innerHTML = '';
      document.body.style.overflow = '';
      return;
    }
    dom.adminModalRoot.innerHTML = `
      <div class="admin-modal-backdrop">
        <div class="admin-modal-sheet" role="dialog" aria-modal="true" aria-labelledby="slot-modal-title">
          <header class="admin-modal-header">
            <div><p class="section-kicker">Гастро-буфет</p><h2 id="slot-modal-title">${escapeHtml(slotModalContext.title)}</h2></div>
            <button class="admin-modal-close" type="button" data-slot-modal-close aria-label="Закрыть">${icon('i-close')}</button>
          </header>
          <div class="admin-modal-body">
            <label class="slot-modal-search">${icon('i-search')}<input id="slot-modal-search" type="search" placeholder="Найти блюдо…" autocomplete="off" value="${escapeHtml(slotModalQuery)}"></label>
            <div class="slot-modal-list" id="slot-modal-list">${slotModalListMarkup()}</div>
          </div>
          <footer class="admin-modal-footer">
            <span id="slot-modal-selected-count">Выбрано: ${slotModalSelected.size}</span>
            <div>
              <button class="button button--secondary" type="button" data-slot-modal-close>Отмена</button>
              <button class="button button--primary" type="button" data-slot-modal-save disabled>${icon('i-plus')} Добавить выбранные (0)</button>
            </div>
          </footer>
        </div>
      </div>`;
    document.body.style.overflow = 'hidden';
  }

  function openSlotModal(editor) {
    slotModalContext = {
      scope: editor.dataset.slotScope,
      dayIndex: Number(editor.dataset.day),
      slot: editor.dataset.slot,
      date: dom.overrideDate.value,
      title: editor.querySelector('.slot-editor-head strong').textContent
    };
    slotModalSelected = new Set();
    slotModalQuery = '';
    renderSlotModal();
    window.setTimeout(() => {
      const search = document.getElementById('slot-modal-search');
      if (search) search.focus();
    }, 30);
  }

  function closeSlotModal() {
    slotModalContext = null;
    slotModalSelected.clear();
    slotModalQuery = '';
    renderSlotModal();
  }

  function persistSlotContext(context, message) {
    const target = slotTarget(context);
    if (!target || !target[context.slot]) return false;
    if (context.scope === 'week') {
      const weeklyMenu = {
        ...state.weeklyMenu,
        [context.dayIndex]: {
          breakfast: [...target.breakfast],
          lunch: [...target.lunch]
        }
      };
      return persist({ ...state, weeklyMenu }, message, 'success');
    }
    const overrides = { ...(state.overrides || {}) };
    if (target.breakfast.length || target.lunch.length) {
      overrides[context.date] = {
        ...(target.breakfast.length ? { breakfast: [...target.breakfast] } : {}),
        ...(target.lunch.length ? { lunch: [...target.lunch] } : {})
      };
    } else {
      delete overrides[context.date];
    }
    return persist({ ...state, overrides }, message, 'success');
  }

  function saveSlotModal() {
    if (!slotModalContext || !slotModalSelected.size) return;
    const context = { ...slotModalContext };
    const target = slotTarget(context);
    if (!target || !target[context.slot]) return;
    slotModalSelected.forEach((id) => {
      if (SLOT_DISH_IDS.has(id) && !target[context.slot].includes(id)) target[context.slot].push(id);
    });
    const count = slotModalSelected.size;
    closeSlotModal();
    persistSlotContext(context, `Добавлено и сохранено блюд: ${count}.`);
  }

  function slotTabsMarkup(scope) {
    return `
      <div class="slot-tabs" role="tablist" aria-label="Приём пищи">
        <button class="slot-tab${buffetActiveSlot === 'breakfast' ? ' is-active' : ''}" type="button" role="tab" aria-selected="${buffetActiveSlot === 'breakfast'}" data-buffet-slot-tab="breakfast" data-tab-scope="${scope}">Завтраки</button>
        <button class="slot-tab${buffetActiveSlot === 'lunch' ? ' is-active' : ''}" type="button" role="tab" aria-selected="${buffetActiveSlot === 'lunch'}" data-buffet-slot-tab="lunch" data-tab-scope="${scope}">Обеды</button>
      </div>`;
  }

  function slotEditorMarkup(scope, dayIndex, slot, ids) {
    const selected = normalizeDishIds(ids);
    const title = slot === 'breakfast' ? 'Завтрак · 09:00–11:00' : 'Обед · 11:00–17:00';
    const available = SLOT_CATALOG.filter((dish) => !selected.includes(dish.id));
    const dayAttribute = scope === 'week' ? `data-day="${dayIndex}"` : '';
    const dishes = selected.length ? selected.map((id) => {
      const dish = dishById(id);
      if (!dish) return '';
      return `
        <div class="slot-dish">
          ${dishPhoto(dish, 'slot-dish-photo')}
          <strong class="slot-dish-name">${escapeHtml(dish.name)}</strong>
          <button class="slot-remove" type="button" data-slot-action="remove" data-dish-id="${escapeHtml(id)}" aria-label="Удалить ${escapeHtml(dish.name)}">${icon('i-close')}</button>
        </div>`;
    }).join('') : '<p class="slot-empty">Блюда пока не добавлены</p>';

    return `
      <div class="slot-editor" data-slot-scope="${scope}" data-slot="${slot}" ${dayAttribute}>
        <div class="slot-editor-head"><strong>${title}</strong><span>${selected.length} ${plural(selected.length, ['блюдо', 'блюда', 'блюд'])}</span></div>
        <div class="slot-dish-list">${dishes}</div>
        <div class="slot-add-row">
          <button class="slot-add-button" type="button" data-slot-action="open" ${available.length ? '' : 'disabled'}>${icon('i-plus')}<span>Добавить блюдо</span></button>
        </div>
      </div>`;
  }

  function renderWeekEditor() {
    const rows = DAYS.map((day) => {
      const menu = weeklyDraft[day.index] || { breakfast: [], lunch: [] };
      return `
        <div class="week-row">
          <div class="week-day"><span class="day-dot">${day.short}</span><span>${day.full}</span></div>
          ${slotEditorMarkup('week', day.index, buffetActiveSlot, menu[buffetActiveSlot])}
        </div>`;
    }).join('');

    dom.weekEditor.innerHTML = `
      ${slotTabsMarkup('week')}
      <div class="week-editor-head" aria-hidden="true"><span>День</span><span>${buffetActiveSlot === 'breakfast' ? 'Завтраки · 09:00–11:00' : 'Обеды · 11:00–17:00'}</span></div>
      ${rows}`;
    bindSlotEditorEvents();
  }

  function renderOverrideFields(reset = true) {
    if (!dom.overrideDate.value) dom.overrideDate.value = Store.dateKey();
    if (reset) resetOverrideDraft();
    dom.overrideFields.innerHTML = `
      ${slotTabsMarkup('override')}
      ${slotEditorMarkup('override', null, buffetActiveSlot, overrideDraft[buffetActiveSlot])}`;
    dom.removeOverride.disabled = !overrideDraft.breakfast.length && !overrideDraft.lunch.length;
    bindSlotEditorEvents();
  }

  function updateSlot(editor, action, dishId) {
    const scope = editor.dataset.slotScope;
    const slot = editor.dataset.slot;
    const dayIndex = Number(editor.dataset.day);
    const target = scope === 'week' ? weeklyDraft[dayIndex] : overrideDraft;
    if (!target || !target[slot]) return false;

    if (action === 'remove') {
      target[slot] = target[slot].filter((id) => id !== dishId);
    }
    if (action === 'add') {
      if (dishId && SLOT_DISH_IDS.has(dishId) && !target[slot].includes(dishId)) {
        target[slot].push(dishId);
      } else if (!dishId) {
        showToast('Сначала выберите блюдо в списке.', 'info');
        return false;
      }
    }
    return true;
  }

  function handleSlotAction(event) {
    const action = event.target.closest('[data-slot-action]');
    if (!action) return;
    const editor = action.closest('[data-slot-scope]');
    if (!editor) return;
    if (action.dataset.slotAction === 'open') {
      openSlotModal(editor);
      return;
    }
    if (action.dataset.slotAction === 'remove') {
      const dishId = action.dataset.dishId;
      updateSlot(editor, 'remove', dishId);
      const dish = dishById(dishId);
      persistSlotContext({
        scope: editor.dataset.slotScope,
        dayIndex: Number(editor.dataset.day),
        slot: editor.dataset.slot,
        date: dom.overrideDate.value
      }, `«${dish ? dish.name : 'Блюдо'}» удалено и сохранено.`);
    }
  }

  function bindSlotEditorEvents() {
    document.querySelectorAll('[data-buffet-slot-tab]').forEach((button) => {
      button.addEventListener('click', (event) => {
        event.preventDefault();
        buffetActiveSlot = button.dataset.buffetSlotTab === 'lunch' ? 'lunch' : 'breakfast';
        renderWeekEditor();
        renderOverrideFields(false);
      });
    });
    document.querySelectorAll('[data-slot-scope]').forEach((editor) => {
      editor.querySelectorAll('[data-slot-action]').forEach((button) => {
        button.addEventListener('click', (event) => {
          event.preventDefault();
          event.stopPropagation();
          handleSlotAction(event);
        });
      });
    });
  }

  function renderWeekSummary() {
    const start = Store.startOfWeek(new Date());
    const end = Store.addDays(start, 6);
    const rangeOptions = { day: 'numeric', month: 'long' };
    dom.weekSummaryRange.textContent = `${formatDate(Store.dateKey(start), rangeOptions)} — ${formatDate(Store.dateKey(end), rangeOptions)}`;

    dom.weekSummaryBody.innerHTML = DAYS.map((day, index) => {
      const key = Store.dateKey(Store.addDays(start, index));
      const menu = Store.getDayMenu(state, key);
      return `
        <tr class="${menu.hasOverride ? 'is-overridden' : ''}">
          <td>
            <div class="summary-day">
              <span class="day-dot">${day.short}</span>
              <span><strong>${day.full}</strong><small>${escapeHtml(formatDate(key, rangeOptions))}</small></span>
            </div>
          </td>
          <td>${escapeHtml(dishNames(menu.breakfast))}</td>
          <td>${escapeHtml(dishNames(menu.lunch))}</td>
          <td><span class="source-badge ${menu.hasOverride ? 'source-badge--override' : ''}">${menu.hasOverride ? 'Точечное изменение' : 'Цикл'}</span></td>
        </tr>
      `;
    }).join('');
  }

  function renderBuffet() {
    const overrides = Object.keys(state.overrides || {}).filter((key) => {
      const value = state.overrides[key];
      return value && (normalizeDishIds(value.breakfast).length || normalizeDishIds(value.lunch).length);
    }).length;
    const buffetAvailable = Data.buffetDishes.filter((dish) => Store.isAvailable(state, dish.id)).length;
    const weeklyPositions = DAYS.reduce((sum, day) => {
      const menu = recurringMenu(day.index);
      return sum + menu.breakfast.length + menu.lunch.length;
    }, 0);

    dom.buffetStats.innerHTML = statsMarkup([
      { icon: 'i-buffet', value: weeklyPositions, label: 'позиций в недельном цикле' },
      { icon: 'i-calendar', value: overrides, label: 'точечных изменений' },
      { icon: 'i-check', value: buffetAvailable, label: `из ${Data.buffetDishes.length} блюд доступно` }
    ]);

    resetWeeklyDraft();
    renderWeekEditor();
    renderOverrideFields();
    renderWeekSummary();
  }

  function saveWeeklyMenu(event) {
    event.preventDefault();
    const weeklyMenu = { ...state.weeklyMenu };

    for (const day of DAYS) {
      const menu = weeklyDraft[day.index] || { breakfast: [], lunch: [] };
      if (!menu.breakfast.length || !menu.lunch.length) {
        showToast(`Добавьте хотя бы одно блюдо в завтрак и обед: ${day.full}.`, 'error');
        return;
      }
      const ids = [...menu.breakfast, ...menu.lunch];
      if (ids.some((id) => !SLOT_DISH_IDS.has(id))) {
        showToast('В расписание можно добавлять только блюда гастро-буфета.', 'error');
        return;
      }
      weeklyMenu[day.index] = {
        breakfast: [...menu.breakfast],
        lunch: [...menu.lunch]
      };
    }

    persist({ ...state, weeklyMenu }, 'Недельное меню гастро-буфета сохранено.');
  }

  function saveOverride(event) {
    event.preventDefault();
    const key = dom.overrideDate.value;
    if (!isValidDateKey(key)) {
      showToast('Выберите корректную дату.', 'error');
      return;
    }
    const breakfast = [...overrideDraft.breakfast];
    const lunch = [...overrideDraft.lunch];
    if (!breakfast.length && !lunch.length) {
      showToast('Добавьте хотя бы одно блюдо для точечного изменения.', 'error');
      return;
    }
    if ([...breakfast, ...lunch].some((id) => !SLOT_DISH_IDS.has(id))) {
      showToast('Выбранное блюдо не относится к гастро-буфету.', 'error');
      return;
    }

    const override = {};
    if (breakfast.length) override.breakfast = breakfast;
    if (lunch.length) override.lunch = lunch;
    persist(
      { ...state, overrides: { ...(state.overrides || {}), [key]: override } },
      `Меню на ${formatDate(key)} обновлено.`
    );
  }

  function removeOverride() {
    const key = dom.overrideDate.value;
    if (!key || !state.overrides || !state.overrides[key]) {
      showToast('Для этой даты нет точечного изменения.', 'info');
      return;
    }
    const overrides = { ...state.overrides };
    delete overrides[key];
    persist({ ...state, overrides }, `Точечное изменение на ${formatDate(key)} удалено.`);
  }

  function relativeDateLabel(key) {
    if (key === Store.dateKey()) return 'Сегодня';
    if (key === Store.keyForOffset(1)) return 'Завтра';
    return '';
  }

  function statusFlow(status) {
    const order = ['new', 'cooking', 'ready', 'done'];
    const currentIndex = Math.max(0, order.indexOf(status));
    return `<div class="status-flow" aria-label="Этап заказа: ${escapeHtml(STATUS[status] ? STATUS[status].label : status)}">${order.map((step, index) => `<span class="status-step ${index < currentIndex ? 'is-complete' : index === currentIndex ? 'is-current' : ''}"></span>`).join('')}</div>`;
  }

  function orderCard(order) {
    const status = STATUS[order.status] || STATUS.new;
    const fulfillment = order.fulfillment === 'delivery';
    const phone = String(order.phone || '');
    const phoneHref = `tel:${phone.replace(/[^\d+]/g, '')}`;
    const items = Array.isArray(order.items) ? order.items : [];
    const total = Number.isFinite(Number(order.total))
      ? Number(order.total)
      : items.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.qty || 0), 0);

    return `
      <article class="order-card ${order.status === 'done' ? 'is-done' : ''}">
        <header class="order-card-header">
          <div class="order-ident">
            <span class="order-id">${escapeHtml(order.id)}</span>
            <span class="order-time">${icon('i-clock')}${escapeHtml(order.time || '—')}</span>
          </div>
          <div class="order-ident">
            <span class="type-badge ${order.type === 'preorder' ? 'type-badge--preorder' : ''}">${order.type === 'preorder' ? 'Предзаказ' : 'Текущий'}</span>
            <span class="status-badge status-badge--${escapeHtml(order.status)}">${escapeHtml(status.label)}</span>
          </div>
        </header>
        <div class="order-card-body">
          <div class="order-customer">
            <h3>${escapeHtml(order.customer || 'Гость')}</h3>
            <a class="order-phone" href="${escapeHtml(phoneHref)}">${icon('i-phone')}${escapeHtml(phone || 'Телефон не указан')}</a>
          </div>
          <div class="order-fulfillment">
            ${icon(fulfillment ? 'i-pin' : 'i-bag')}
            <div>
              <strong>${fulfillment ? 'Доставка' : 'Самовывоз'}</strong>
              <span>${escapeHtml(fulfillment ? (order.address || 'Адрес не указан') : 'Кафе «Лагманыч»')}</span>
            </div>
          </div>
        </div>
        <div class="order-items-wrap">
          <p class="order-items-title">Состав заказа</p>
          <ul class="order-items">
            ${items.map((item) => {
              const dish = dishById(item.id) || { name: item.name || item.id || 'Блюдо', image: item.image || '', price: item.price };
              const itemTotal = Number(item.price || 0) * Number(item.qty || 0);
              return `
                <li class="order-item">
                  ${dish ? dishPhoto(dish, 'order-item-photo') : '<span class="order-item-photo"></span>'}
                  <span class="order-item-name">${escapeHtml(dish ? dish.name : item.id)}</span>
                  <span class="order-item-qty">${Number(item.qty || 0)} × ${escapeHtml(money(itemTotal))}</span>
                </li>
              `;
            }).join('') || '<li class="order-item-name">Состав заказа не указан</li>'}
          </ul>
        </div>
        ${statusFlow(order.status)}
        <footer class="order-card-footer">
          <div class="order-total"><span>Итого</span><strong>${escapeHtml(money(total))}</strong></div>
          ${status.next
            ? `<button class="button button--primary order-action" type="button" data-order-action="advance" data-order-id="${escapeHtml(order.id)}" data-next-status="${status.next}">${escapeHtml(status.action)}</button>`
            : `<span class="done-note">${icon('i-check')}Заказ завершён</span>`}
        </footer>
      </article>
    `;
  }

  function renderOrders() {
    const activeOrders = state.orders.filter((order) => order.status !== 'done');
    const completedOrders = state.orders.filter((order) => order.status === 'done');
    const workCount = activeOrders.filter((order) => order.status === 'new' || order.status === 'cooking').length;
    const readyCount = activeOrders.filter((order) => order.status === 'ready').length;
    const preorderCount = activeOrders.filter((order) => order.type === 'preorder').length;
    const kpiCard = (key, iconName, value, label) => `
      <button class="stat-card order-kpi${ui.orderArchive === 'active' && ui.orderFilter === key ? ' is-active' : ''}" type="button" data-order-kpi="${key}" aria-pressed="${ui.orderArchive === 'active' && ui.orderFilter === key}">
        <span class="stat-icon">${icon(iconName)}</span>
        <span class="stat-copy"><strong>${value}</strong><span>${label}</span></span>
      </button>`;
    dom.ordersStats.innerHTML = [
      kpiCard('work', 'i-clock', workCount, 'Заказов в работе'),
      kpiCard('ready', 'i-check', readyCount, 'Готовы к выдаче'),
      kpiCard('preorder', 'i-calendar', preorderCount, 'Предзаказов')
    ].join('');

    document.querySelectorAll('[data-order-archive]').forEach((button) => {
      const active = button.dataset.orderArchive === ui.orderArchive;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    dom.resetOrderKpi.hidden = ui.orderArchive !== 'active' || ui.orderFilter === 'all';

    const query = normalize(ui.orderQuery);
    const archiveOrders = ui.orderArchive === 'done' ? completedOrders : activeOrders;
    const filtered = archiveOrders
      .filter((order) => {
        if (ui.orderArchive === 'done' || ui.orderFilter === 'all') return true;
        if (ui.orderFilter === 'work') return order.status === 'new' || order.status === 'cooking';
        if (ui.orderFilter === 'ready') return order.status === 'ready';
        if (ui.orderFilter === 'preorder') return order.type === 'preorder';
        return true;
      })
      .filter((order) => !query || normalize(`${order.customer || ''} ${order.phone || ''} ${order.id || ''}`).includes(query))
      .slice()
      .sort((a, b) => String(a.date).localeCompare(String(b.date)) || String(a.time || '').localeCompare(String(b.time || '')) || String(a.createdAt || '').localeCompare(String(b.createdAt || '')));

    dom.ordersResultsCount.textContent = `Показано ${filtered.length} из ${archiveOrders.length} ${plural(archiveOrders.length, ['заказ', 'заказа', 'заказов'])}`;
    dom.ordersGroups.hidden = filtered.length === 0;
    dom.ordersEmpty.hidden = filtered.length !== 0;

    if (!filtered.length) {
      dom.ordersEmptyCopy.textContent = ui.orderArchive === 'done'
        ? 'В архиве пока нет выполненных заказов.'
        : state.orders.length
          ? 'Попробуйте выбрать другой показатель или изменить поисковый запрос.'
          : 'Новые заказы из клиентского приложения появятся здесь автоматически.';
      return;
    }

    const groups = new Map();
    filtered.forEach((order) => {
      const key = order.date || 'Без даты';
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(order);
    });

    dom.ordersGroups.innerHTML = Array.from(groups.entries()).map(([date, orders]) => {
      const validDate = isValidDateKey(date);
      const relative = validDate ? relativeDateLabel(date) : '';
      const dateTitle = validDate
        ? formatDate(date, { weekday: 'long', day: 'numeric', month: 'long' })
        : date;
      return `
        <section class="order-group" aria-label="${escapeHtml(dateTitle)}">
          <div class="order-date-heading">
            <h2>${escapeHtml(dateTitle)}</h2>
            ${relative ? `<span class="date-tag">${relative}</span>` : ''}
          </div>
          <div class="orders-list">${orders.map(orderCard).join('')}</div>
        </section>
      `;
    }).join('');
  }

  function renderBanquets() {
    const requests = (state.banquetRequests || []).slice().sort((a, b) => String(a.date).localeCompare(String(b.date)) || String(a.time || '').localeCompare(String(b.time || '')));
    const active = requests.filter((request) => request.status !== 'done').length;
    const guests = requests.reduce((sum, request) => sum + Number(request.guests || 0), 0);
    dom.banquetStats.innerHTML = statsMarkup([
      { icon: 'i-calendar', value: requests.length, label: 'заявок на банкеты' },
      { icon: 'i-clock', value: active, label: 'требуют обработки' },
      { icon: 'i-admins', value: guests, label: 'гостей всего' }
    ]);
    dom.banquetResultsCount.textContent = `Показано ${requests.length} ${plural(requests.length, ['заявка', 'заявки', 'заявок'])}`;
    dom.banquetRequestList.hidden = requests.length === 0;
    dom.banquetEmpty.hidden = requests.length !== 0;
    dom.banquetRequestList.innerHTML = requests.map((request) => {
      const status = BANQUET_STATUS[request.status] || BANQUET_STATUS.new;
      const items = Array.isArray(request.items) ? request.items : [];
      return `
        <article class="banquet-request-card">
          <header class="banquet-request-header">
            <div><span class="order-id">${escapeHtml(request.id)}</span><span class="order-time">${icon('i-calendar')}${escapeHtml(formatDate(request.date, { day: 'numeric', month: 'long' }))} · ${escapeHtml(request.time || '—')}</span></div>
            <span class="status-badge status-badge--${escapeHtml(request.status)}">${escapeHtml(status.label)}</span>
          </header>
          <div class="banquet-request-body">
            <div class="order-customer"><h3>${escapeHtml(request.customer || 'Гость')}</h3><a class="order-phone" href="tel:${escapeHtml(String(request.phone || '').replace(/[^\d+]/g, ''))}">${icon('i-phone')}${escapeHtml(request.phone || 'Телефон не указан')}</a></div>
            <div class="banquet-request-meta"><span><strong>${Number(request.guests || 0)}</strong> гостей</span><span><strong>${Number(request.durationHours || 0)}</strong> ч. бронирования</span></div>
          </div>
          <div class="order-items-wrap">
            <p class="order-items-title">Меню и порции</p>
            <ul class="order-items">
              ${items.map((item) => {
                const dish = dishById(item.id) || { name: item.name || item.id || 'Блюдо', image: item.image || '', price: item.price };
                const itemTotal = Number(item.price || 0) * Number(item.qty || 0);
                return `<li class="order-item">${dish ? dishPhoto(dish, 'order-item-photo') : '<span class="order-item-photo"></span>'}<span class="order-item-name">${escapeHtml(dish ? dish.name : item.name || item.id)}</span><span class="order-item-qty">${Number(item.qty || 0)} порц. × ${escapeHtml(money(itemTotal))}</span></li>`;
              }).join('') || '<li class="order-item-name">Состав меню не указан</li>'}
            </ul>
            ${request.comment ? `<p class="banquet-comment">${escapeHtml(request.comment)}</p>` : ''}
          </div>
          <footer class="order-card-footer">
            <div class="order-total"><span>Итого</span><strong>${escapeHtml(money(request.total || items.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.qty || 0), 0)))}</strong></div>
            ${status.next ? `<button class="button button--primary order-action" type="button" data-banquet-action="advance" data-banquet-id="${escapeHtml(request.id)}" data-next-status="${status.next}">${escapeHtml(status.action)}</button>` : `<span class="done-note">${icon('i-check')}Заявка завершена</span>`}
          </footer>
        </article>`;
    }).join('');
  }

  function advanceBanquet(id, nextStatus) {
    const request = (state.banquetRequests || []).find((item) => item.id === id);
    if (!request || !BANQUET_STATUS[request.status] || BANQUET_STATUS[request.status].next !== nextStatus || !BANQUET_STATUS[nextStatus]) {
      showToast('Эта заявка уже обновлена в другой вкладке.', 'info');
      return;
    }
    const banquetRequests = state.banquetRequests.map((item) => item.id === id ? { ...item, status: nextStatus } : item);
    persist({ ...state, banquetRequests }, `${id}: банкет отмечен как «${BANQUET_STATUS[nextStatus].label}».`);
  }

  function advanceOrder(id, nextStatus) {
    const order = state.orders.find((item) => item.id === id);
    if (!order || !STATUS[order.status] || STATUS[order.status].next !== nextStatus || !STATUS[nextStatus]) {
      showToast('Этот заказ уже обновлён в другой вкладке.', 'info');
      return;
    }
    const orders = state.orders.map((item) => item.id === id ? { ...item, status: nextStatus } : item);
    persist({ ...state, orders }, `${id}: статус изменён на «${STATUS[nextStatus].label}».`);
  }

  function activeOwners() {
    return state.admins.filter((admin) => admin.active && admin.role === 'owner');
  }

  function canChangeOwner(admin, action) {
    if (!admin.active || admin.role !== 'owner') return true;
    if (activeOwners().length > 1) return true;
    showToast(action === 'deactivate'
      ? 'Нельзя деактивировать последнего активного владельца.'
      : 'Нельзя понизить последнего активного владельца. Сначала назначьте другого владельца.', 'error');
    return false;
  }

  function renderAdmins() {
    if (!isOwner()) {
      dom.adminList.innerHTML = '';
      dom.adminsStats.innerHTML = '';
      return;
    }
    const active = state.admins.filter((admin) => admin.active).length;
    const owners = activeOwners().length;

    dom.adminsStats.innerHTML = statsMarkup([
      { icon: 'i-admins', value: state.admins.length, label: 'пользователей в команде' },
      { icon: 'i-check', value: active, label: 'активных администраторов' },
      { icon: 'i-stock', value: owners, label: 'активных владельцев' }
    ]);

    const admins = state.admins.slice().sort((a, b) => {
      if (a.role !== b.role) return a.role === 'owner' ? -1 : 1;
      if (a.active !== b.active) return a.active ? -1 : 1;
      return String(a.name).localeCompare(String(b.name), 'ru');
    });

    dom.adminList.innerHTML = admins.map((admin) => `
      <article class="admin-card ${admin.active ? '' : 'is-inactive'}">
        <span class="avatar avatar--large ${admin.active ? 'avatar--gold' : 'avatar--muted'}">${escapeHtml(initials(admin.name))}</span>
        <div class="admin-card-main">
          <div class="admin-card-name">
            <strong>${escapeHtml(admin.name)}</strong>
            ${admin.id === state.adminSession ? '<span class="current-user-badge">Это вы</span>' : ''}
          </div>
          <a class="admin-card-phone" href="tel:${escapeHtml(String(admin.phone || '').replace(/[^\d+]/g, ''))}">${escapeHtml(admin.phone || 'Телефон не указан')}</a>
        </div>
        <div class="admin-card-controls">
          <label>
            <span class="sr-only">Роль: ${escapeHtml(admin.name)}</span>
            <select class="admin-role-select" data-admin-role data-admin-id="${escapeHtml(admin.id)}" aria-label="Роль: ${escapeHtml(admin.name)}">
              <option value="admin" ${admin.role === 'admin' ? 'selected' : ''}>Администратор</option>
              <option value="owner" ${admin.role === 'owner' ? 'selected' : ''}>Владелец</option>
            </select>
          </label>
          <button class="admin-toggle ${admin.active ? '' : 'is-activate'}" type="button" data-admin-toggle data-admin-id="${escapeHtml(admin.id)}" aria-label="${escapeHtml(`${admin.active ? 'Деактивировать' : 'Активировать'} ${admin.name}`)}">${admin.active ? 'Деактивировать' : 'Активировать'}</button>
        </div>
      </article>
    `).join('') + `
      <p class="owner-guard-note">${icon('i-info')}<span>Последний активный владелец не может быть деактивирован или понижен. Обычный администратор не видит этот раздел.</span></p>
    `;
  }

  function changeAdminRole(id, role) {
    const admin = state.admins.find((item) => item.id === id);
    if (!admin || admin.role === role || !['owner', 'admin'].includes(role)) return;
    if (role !== 'owner' && !canChangeOwner(admin, 'demote')) {
      renderAdmins();
      return;
    }

    const admins = state.admins.map((item) => item.id === id ? { ...item, role } : item);
    persist({ ...state, admins }, `Роль пользователя «${admin.name}» изменена: ${roleLabel(role)}.`);
  }

  function toggleAdmin(id) {
    const admin = state.admins.find((item) => item.id === id);
    if (!admin) return;
    if (admin.active && !canChangeOwner(admin, 'deactivate')) return;
    if (admin.active && state.admins.filter((item) => item.active).length <= 1) {
      showToast('В системе должен остаться хотя бы один активный администратор.', 'error');
      return;
    }

    const admins = state.admins.map((item) => item.id === id ? { ...item, active: !item.active } : item);
    let adminSession = state.adminSession;
    if (admin.active && admin.id === adminSession) {
      const nextAdmin = admins.find((item) => item.active && item.id !== admin.id);
      if (!nextAdmin) {
        showToast('Нельзя деактивировать единственного активного пользователя.', 'error');
        return;
      }
      adminSession = nextAdmin.id;
    }

    persist(
      { ...state, admins, adminSession },
      `Пользователь «${admin.name}» ${admin.active ? 'деактивирован' : 'активирован'}.`
    );
  }

  function addAdmin(event) {
    event.preventDefault();
    const name = dom.newAdminName.value.trim().replace(/\s+/g, ' ');
    const phone = dom.newAdminPhone.value.trim();
    const role = dom.newAdminRole.value;
    const digits = phone.replace(/\D/g, '');

    if (name.length < 2) {
      showToast('Укажите имя и фамилию администратора.', 'error');
      dom.newAdminName.focus();
      return;
    }
    if (digits.length < 10 || digits.length > 15) {
      showToast('Укажите корректный номер телефона.', 'error');
      dom.newAdminPhone.focus();
      return;
    }
    if (!['owner', 'admin'].includes(role)) {
      showToast('Выберите роль администратора.', 'error');
      return;
    }
    if (state.admins.some((admin) => String(admin.phone || '').replace(/\D/g, '') === digits)) {
      showToast('Администратор с таким телефоном уже добавлен.', 'error');
      dom.newAdminPhone.focus();
      return;
    }

    const id = `admin-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const admins = [...state.admins, { id, name, phone, role, active: true }];
    if (!persist({ ...state, admins }, `Администратор «${name}» добавлен в команду.`)) return;
    dom.addAdminForm.reset();
    dom.newAdminName.focus();
  }

  function switchAdmin(id) {
    const admin = state.admins.find((item) => item.id === id && item.active);
    if (!admin) return;
    persist({ ...state, adminSession: id }, `Активный пользователь: ${admin.name} · ${roleLabel(admin.role)}.`, 'info');
    if (admin.role !== 'owner') ui.view = 'stock';
  }

  function updateClock() {
    const now = new Date();
    dom.currentDate.textContent = new Intl.DateTimeFormat('ru-RU', {
      weekday: 'long', day: 'numeric', month: 'long'
    }).format(now);
    dom.currentTime.textContent = `${Store.pad(now.getHours())}:${Store.pad(now.getMinutes())} · локальное время`;
  }

  function syncState(showFeedback) {
    const nextState = Store.loadState();
    const signature = JSON.stringify(nextState);
    if (signature === lastStateSignature) {
      if (showFeedback) showToast('Данные уже актуальны.', 'info');
      return;
    }
    const previousOrderCount = state.orders.length;
    const previousBanquetCount = (state.banquetRequests || []).length;
    const scrollY = window.scrollY;
    state = nextState;
    lastStateSignature = signature;
    renderAll();
    window.scrollTo({ top: scrollY, behavior: 'instant' });
    if (state.orders.length > previousOrderCount) {
      showToast(`Новых заказов: ${state.orders.length - previousOrderCount}.`, 'success');
    } else if ((state.banquetRequests || []).length > previousBanquetCount) {
      showToast(`Новых банкетных заявок: ${(state.banquetRequests || []).length - previousBanquetCount}.`, 'success');
    } else if (showFeedback) {
      showToast('Данные обновлены.', 'success');
    }
  }

  function renderAll() {
    renderIdentity();
    renderViewState();
    renderAdminMainMenu();
    renderStock();
    renderBuffet();
    renderOrders();
    renderBanquets();
    renderAdmins();
    updateClock();
  }

  function bindEvents() {
    document.querySelectorAll('.nav-item[data-view]').forEach((button) => {
      button.addEventListener('click', () => setView(button.dataset.view));
    });

    dom.adminSwitch.addEventListener('change', () => switchAdmin(dom.adminSwitch.value));

    dom.adminMainMenuButton.addEventListener('click', () => openAdminMainMenuModal('add', ui.adminMenuCategory, null));
    dom.adminMenuChips.addEventListener('click', (event) => {
      const button = event.target.closest('[data-admin-menu-filter]');
      if (!button) return;
      ui.adminMenuCategory = button.dataset.adminMenuFilter;
      document.querySelectorAll('[data-admin-menu-filter]').forEach((chip) => chip.classList.toggle('is-active', chip === button));
      const target = document.getElementById(button.dataset.target);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    dom.adminMenuSections.addEventListener('click', (event) => {
      const button = event.target.closest('[data-admin-main-menu-action]');
      if (!button) return;
      const category = button.dataset.category;
      if (button.dataset.adminMainMenuAction === 'edit') {
        const item = (state.mainMenu[category] || [])[Number(button.dataset.index)];
        if (item) openAdminMainMenuModal('edit', category, item);
      }
      if (button.dataset.adminMainMenuAction === 'delete') openAdminMainMenuDelete(category, button.dataset.id, button.dataset.name);
    });

    document.querySelectorAll('[data-stock-filter]').forEach((button) => {
      button.addEventListener('click', () => {
        ui.stockFilter = button.dataset.stockFilter;
        document.querySelectorAll('[data-stock-filter]').forEach((item) => {
          const active = item === button;
          item.classList.toggle('is-active', active);
          item.setAttribute('aria-pressed', String(active));
        });
        renderStock();
      });
    });

    dom.stockSearch.addEventListener('input', () => {
      ui.stockQuery = dom.stockSearch.value;
      renderStock();
    });

    dom.stockGrid.addEventListener('click', (event) => {
      const button = event.target.closest('[data-stock-id]');
      if (button) toggleStock(button.dataset.stockId);
    });

    $('reset-stock-filters').addEventListener('click', () => {
      ui.stockFilter = 'all';
      ui.stockQuery = '';
      dom.stockSearch.value = '';
      document.querySelectorAll('[data-stock-filter]').forEach((button) => {
        const active = button.dataset.stockFilter === 'all';
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-pressed', String(active));
      });
      renderStock();
      dom.stockSearch.focus();
    });

    dom.weeklyForm.addEventListener('submit', saveWeeklyMenu);
    dom.overrideForm.addEventListener('submit', saveOverride);
    dom.removeOverride.addEventListener('click', removeOverride);
    dom.overrideDate.addEventListener('change', () => {
      const scrollY = window.scrollY;
      renderOverrideFields(true);
      window.scrollTo({ top: scrollY, behavior: 'instant' });
    });

    dom.adminModalRoot.addEventListener('click', (event) => {
      if (event.target.closest('[data-slot-modal-close]')) closeSlotModal();
      if (event.target.closest('[data-slot-modal-save]')) saveSlotModal();
      if (event.target.closest('[data-admin-main-close]')) closeAdminMainMenuModal();
      if (event.target.closest('[data-admin-main-delete-confirm]')) confirmAdminMainMenuDelete();
    });
    document.addEventListener('submit', (event) => {
      if (event.target.id === 'admin-main-menu-form') {
        event.preventDefault();
        saveAdminMainMenuForm(event.target);
      }
    });
    dom.adminModalRoot.addEventListener('input', (event) => {
      if (event.target.id === 'slot-modal-search') {
        slotModalQuery = event.target.value;
        const list = document.getElementById('slot-modal-list');
        if (list) list.innerHTML = slotModalListMarkup();
      }
    });
    dom.adminModalRoot.addEventListener('change', (event) => {
      if (!event.target.matches('[data-slot-modal-dish]')) return;
      if (event.target.checked) slotModalSelected.add(event.target.value);
      else slotModalSelected.delete(event.target.value);
      updateSlotModalFooter();
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && slotModalContext) closeSlotModal();
      if (event.key === 'Escape' && (adminMainMenuModal || adminMainMenuDelete)) closeAdminMainMenuModal();
    });

    dom.refreshOrders.addEventListener('click', () => syncState(true));

    document.querySelectorAll('[data-order-archive]').forEach((button) => {
      button.addEventListener('click', () => {
        ui.orderArchive = button.dataset.orderArchive === 'done' ? 'done' : 'active';
        if (ui.orderArchive === 'done') ui.orderFilter = 'all';
        renderOrders();
      });
    });

    dom.ordersStats.addEventListener('click', (event) => {
      const button = event.target.closest('[data-order-kpi]');
      if (!button) return;
      ui.orderArchive = 'active';
      ui.orderFilter = button.dataset.orderKpi;
      renderOrders();
    });

    dom.resetOrderKpi.addEventListener('click', () => {
      ui.orderArchive = 'active';
      ui.orderFilter = 'all';
      renderOrders();
    });

    dom.ordersSearch.addEventListener('input', () => {
      ui.orderQuery = dom.ordersSearch.value;
      renderOrders();
    });

    dom.ordersGroups.addEventListener('click', (event) => {
      const button = event.target.closest('[data-order-action="advance"]');
      if (button) advanceOrder(button.dataset.orderId, button.dataset.nextStatus);
    });

    dom.banquetRequestList.addEventListener('click', (event) => {
      const button = event.target.closest('[data-banquet-action="advance"]');
      if (button) advanceBanquet(button.dataset.banquetId, button.dataset.nextStatus);
    });

    $('reset-orders-filters').addEventListener('click', () => {
      ui.orderArchive = 'active';
      ui.orderFilter = 'all';
      ui.orderQuery = '';
      dom.ordersSearch.value = '';
      renderOrders();
      dom.ordersSearch.focus();
    });

    dom.addAdminForm.addEventListener('submit', addAdmin);
    dom.adminList.addEventListener('change', (event) => {
      const select = event.target.closest('[data-admin-role]');
      if (select) changeAdminRole(select.dataset.adminId, select.value);
    });
    dom.adminList.addEventListener('click', (event) => {
      const button = event.target.closest('[data-admin-toggle]');
      if (button) toggleAdmin(button.dataset.adminId);
    });

    document.addEventListener('error', (event) => {
      const image = event.target;
      if (image && image.matches && image.matches('img[data-dish-image]')) {
        image.hidden = true;
      }
    }, true);
  }

  bindEvents();
  renderAll();
  lastStateSignature = JSON.stringify(state);
  Store.subscribe(() => syncState(false));
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) syncState(false);
  });
  window.addEventListener('focus', () => syncState(false));
  window.setInterval(updateClock, 30000);
})();
