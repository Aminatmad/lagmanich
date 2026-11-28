(function () {
  'use strict';

  const image = (id) => {
    const localImages = {
      'photo-1547592180-85f173990554': 'assets/food/lagman.svg',
      'photo-1569718212165-3a8278d5f624': 'assets/food/lagman.svg',
      'photo-1551183053-bf91a1d81141': 'assets/food/lagman.svg',
      'photo-1563245372-f21724e3856d': 'assets/food/manti.svg',
      'photo-1603105037880-880cd4edfb0d': 'assets/food/manti.svg',
      'photo-1512058564366-18510be2db19': 'assets/food/plov.svg',
      'photo-1601050690117-94eb9413eb8f': 'assets/food/plov.svg',
      'photo-1601050690597-df0568f70950': 'assets/food/pastry.svg',
      'photo-1529193591184-b1d58069ecdd': 'assets/food/shashlyk.svg',
      'photo-1555939594-58d7cb561ad1': 'assets/food/shashlyk.svg',
      'photo-1509440159596-0249088772ff': 'assets/food/pastry.svg',
      'photo-1519676867240-f03562e46f6f': 'assets/food/pastry.svg',
      'photo-1546069901-ba9599a7e63c': 'assets/food/salad.svg',
      'photo-1512621776951-a57141f2eefd': 'assets/food/salad.svg',
      'photo-1544787219-7f47ccb76574': 'assets/food/drinks.svg',
      'photo-1513558161293-cdaf765ed2fd': 'assets/food/drinks.svg',
      'photo-1544145945-f90425340c7e': 'assets/food/drinks.svg',
      'photo-1525351484163-7529414344d8': 'assets/food/breakfast.svg'
    };
    return localImages[id] || 'assets/food/lagman.svg';
  };

  const categories = [
    { id: 'lagmany', title: 'Лагманы', subtitle: 'Наваристые, с домашней лапшой' },
    { id: 'manty', title: 'Манты', subtitle: 'Паровые, с сочным фаршем' },
    { id: 'plov', title: 'Плов', subtitle: 'В казане, с настоящим зирой' },
    { id: 'shashlyk', title: 'Шашлык', subtitle: 'На углях, с дымком' },
    { id: 'vypechka', title: 'Выпечка', subtitle: 'Из тандыра прямо к столу' },
    { id: 'salaty', title: 'Салаты', subtitle: 'Свежие и яркие' },
    { id: 'napitki', title: 'Напитки', subtitle: 'Чай, лимонады и компоты' }
  ];

  const dishes = [
    {
      id: 'lagman-classic', category: 'lagmany', name: 'Лагман классический', price: 390,
      description: 'Говядина, домашняя лапша, томаты, сладкий перец и зелень.',
      image: image('photo-1547592180-85f173990554'), tags: ['С говядиной'], badge: 'Хит', spicy: false
    },
    {
      id: 'lagman-beef', category: 'lagmany', name: 'Лагман с говядиной', price: 440,
      description: 'Наваристый бульон, рубленая говядина, морковь и пряности.',
      image: image('photo-1569718212165-3a8278d5f624'), tags: ['С говядиной', 'Острое'], badge: '', spicy: true
    },
    {
      id: 'lagman-lamb', category: 'lagmany', name: 'Лагман с бараниной', price: 470,
      description: 'Нежная баранина, лапша ручной работы, овощи и кинза.',
      image: image('photo-1551183053-bf91a1d81141'), tags: ['С бараниной'], badge: '', spicy: false
    },
    {
      id: 'manti-classic', category: 'manty', name: 'Манты классические', price: 290,
      description: 'Тонкое тесто, говядина с бараниной, лук и чёрный перец.',
      image: image('photo-1563245372-f21724e3856d'), tags: ['С говядиной', 'С бараниной'], badge: 'Хит', spicy: false
    },
    {
      id: 'manti-pumpkin', category: 'manty', name: 'Манты с тыквой', price: 330,
      description: 'Сладкая тыква, баранина, лук и немного кинзы.',
      image: image('photo-1603105037880-880cd4edfb0d'), tags: ['С бараниной'], badge: 'Новинка', spicy: false
    },
    {
      id: 'manti-spicy', category: 'manty', name: 'Манты острые', price: 340,
      description: 'Говядина, острый перец, чеснок и свежая зелень.',
      image: image('photo-1563245372-f21724e3856d'), tags: ['С говядиной', 'Острое'], badge: '', spicy: true
    },
    {
      id: 'plov-classic', category: 'plov', name: 'Плов узбекский', price: 360,
      description: 'Рис-девзира, баранина, морковь, нут и зира.',
      image: image('photo-1512058564366-18510be2db19'), tags: ['С бараниной'], badge: 'Хит', spicy: false
    },
    {
      id: 'plov-lamb', category: 'plov', name: 'Плов с ягнёнком', price: 430,
      description: 'Отборная баранина, золотистый рис и жареная морковь.',
      image: image('photo-1601050690117-94eb9413eb8f'), tags: ['С бараниной'], badge: '', spicy: false
    },
    {
      id: 'plov-chicken', category: 'plov', name: 'Плов с курицей', price: 340,
      description: 'Нежная курица, рис, специи и garniture из овощей.',
      image: image('photo-1512058564366-18510be2db19'), tags: ['С курицей'], badge: '', spicy: false
    },
    {
      id: 'shashlyk-lamb', category: 'shashlyk', name: 'Шашлык из баранины', price: 490,
      description: 'Сочная баранина на углях, лук и лепёшка.',
      image: image('photo-1529193591184-b1d58069ecdd'), tags: ['С бараниной'], badge: 'Хит', spicy: false
    },
    {
      id: 'shashlyk-beef', category: 'shashlyk', name: 'Шашлык из говядины', price: 450,
      description: 'Маринованная говядина, помидоры и соус из зелени.',
      image: image('photo-1555939594-58d7cb561ad1'), tags: ['С говядиной'], badge: '', spicy: false
    },
    {
      id: 'shashlyk-chicken', category: 'shashlyk', name: 'Шашлык из курицы', price: 390,
      description: 'Филе курицы, свежие овощи и лаваш.',
      image: image('photo-1555939594-58d7cb561ad1'), tags: ['С курицей'], badge: '', spicy: false
    },
    {
      id: 'samosa', category: 'vypechka', name: 'Самса с бараниной', price: 160,
      description: 'Хрустящее слоёное тесто, баранина и специи.',
      image: image('photo-1601050690597-df0568f70950'), tags: ['С бараниной'], badge: '', spicy: false
    },
    {
      id: 'tandir-nan', category: 'vypechka', name: 'Тандыр-нан', price: 120,
      description: 'Свежий хлеб с кунжутом из глиняной печи.',
      image: image('photo-1509440159596-0249088772ff'), tags: [], badge: '', spicy: false
    },
    {
      id: 'baklava', category: 'vypechka', name: 'Пахлава', price: 190,
      description: 'Слоёное тесто, орехи и фисташковый сироп.',
      image: image('photo-1519676867240-f03562e46f6f'), tags: [], badge: 'Десерт', spicy: false
    },
    {
      id: 'achichuk', category: 'salaty', name: 'Ачичук', price: 190,
      description: 'Помидоры, огурец, лук, зелень и курдючное масло.',
      image: image('photo-1546069901-ba9599a7e63c'), tags: ['Острое'], badge: '', spicy: true
    },
    {
      id: 'salad-tender', category: 'salaty', name: 'Салат из нежной телятины', price: 260,
      description: 'Телятина, свежие овощи, салат и ореховый соус.',
      image: image('photo-1546069901-ba9599a7e63c'), tags: ['С говядиной'], badge: '', spicy: false
    },
    {
      id: 'suzma-salad', category: 'salaty', name: 'Салат с сузмой', price: 220,
      description: 'Сырная сузма, огурцы, помидоры и ароматная зелень.',
      image: image('photo-1512621776951-a57141f2eefd'), tags: [], badge: '', spicy: false
    },
    {
      id: 'green-tea', category: 'napitki', name: 'Зелёный чай', price: 120,
      description: 'Крупнолистовой чай, чайник на двоих.',
      image: image('photo-1544787219-7f47ccb76574'), tags: [], badge: '', spicy: false
    },
    {
      id: 'lemonade', category: 'napitki', name: 'Домашний лимонад', price: 190,
      description: 'Лимон, мята, имбирь и газированная вода.',
      image: image('photo-1513558161293-cdaf765ed2fd'), tags: [], badge: '', spicy: false
    },
    {
      id: 'compote', category: 'napitki', name: 'Компот из сухофруктов', price: 160,
      description: 'Изюм, курага, яблоко и немного корицы.',
      image: image('photo-1544145945-f90425340c7e'), tags: [], badge: '', spicy: false
    }
  ];

  const semiFinished = [
    {
      id: 'semi-lagman', category: 'zagotovki', name: 'Набор для лагмана', price: 690,
      description: 'Лапша, бульон, мясо и овощи. Всё для 4 порций дома.',
      image: image('photo-1551183053-bf91a1d81141'), tags: ['С говядиной', 'На дом'], badge: 'Полуфабрикат', spicy: false
    },
    {
      id: 'semi-manti', category: 'zagotovki', name: 'Манты для дома', price: 590,
      description: '20 замороженных мант с бараниной и тыквой.',
      image: image('photo-1563245372-f21724e3856d'), tags: ['С бараниной', 'На дом'], badge: 'Полуфабрикат', spicy: false
    },
    {
      id: 'semi-plov', category: 'zagotovki', name: 'Плов в наборе', price: 750,
      description: 'Рис, баранина, морковь, зира и нут для 4 порций.',
      image: image('photo-1512058564366-18510be2db19'), tags: ['С бараниной', 'На дом'], badge: 'Полуфабрикат', spicy: false
    }
  ];

  const buffetDishes = [
    { id: 'bf-manti-pumpkin', name: 'Манти с тыквой', price: 320, image: image('photo-1563245372-f21724e3856d'), description: 'Паровая тыква, баранина и ароматная зелень.', tags: ['С бараниной'] },
    { id: 'bf-omlet', name: 'Омлет с зеленью', price: 250, image: image('photo-1525351484163-7529414344d8'), description: 'Яйца, помидоры, укроп и зеленый лук.', tags: ['Вегетарианское'] },
    { id: 'bf-syrniki', name: 'Сырники с сузмой', price: 280, image: image('photo-1519676867240-f03562e46f6f'), description: 'Нежные сырники, сметана и лепестки миндаля.', tags: [] },
    { id: 'bf-asyaka', name: 'Асяка', price: 290, image: image('photo-1547592180-85f173990554'), description: 'Рис, нут, морковь и специи в казанке.', tags: ['Вегетарианское'] },
    { id: 'bf-mastava', name: 'Мастава', price: 260, image: image('photo-1547592180-85f173990554'), description: 'Рисовый суп с бараниной и жареной морковью.', tags: ['С бараниной'] },
    { id: 'bf-kichiri', name: 'Кичори', price: 300, image: image('photo-1512058564366-18510be2db19'), description: 'Рис с нутом, изюмом и морковью.', tags: ['Вегетарианское'] },
    { id: 'bf-shakshuka', name: 'Шакшука', price: 330, image: image('photo-1546069901-ba9599a7e63c'), description: 'Яйца, томаты, сладкий перец и острый соус.', tags: ['Острое'] },
    { id: 'bf-plov', name: 'Плов с бараниной', price: 420, image: image('photo-1512058564366-18510be2db19'), description: 'Рис-девзира, баранина, морковь и зира.', tags: ['С бараниной'] },
    { id: 'bf-lagman', name: 'Лагман в казане', price: 460, image: image('photo-1569718212165-3a8278d5f624'), description: 'Говядина, домашняя лапша и овощной рагу.', tags: ['С говядиной'] },
    { id: 'bf-dimlama', name: 'Димлама', price: 520, image: image('photo-1547592180-85f173990554'), description: 'Баранина, картофель, лук и специи в казане.', tags: ['С бараниной'] },
    { id: 'bf-shashlyk', name: 'Шашлык из баранины', price: 550, image: image('photo-1529193591184-b1d58069ecdd'), description: 'На углях, с лавашом и соусом из зелени.', tags: ['С бараниной'] },
    { id: 'bf-kazan-kabob', name: 'Казан-кабоб', price: 590, image: image('photo-1555939594-58d7cb561ad1'), description: 'Говядина с картофелем, томатами и специями.', tags: ['С говядиной'] },
    { id: 'bf-mastava-lunch', name: 'Мастава с бараниной', price: 390, image: image('photo-1547592180-85f173990554'), description: 'Насыщенный суп с рисом и бараниной.', tags: ['С бараниной'] },
    { id: 'bf-chicken-plov', name: 'Плов с курицей', price: 390, image: image('photo-1512058564366-18510be2db19'), description: 'Рис, курица, морковь и немного кинзы.', tags: ['С курицей'] }
  ];

  const banquetCategories = [
    { id: 'zakuski', title: 'Закуски', subtitle: 'Для начала праздничного стола' },
    { id: 'goryachee', title: 'Горячее', subtitle: 'Горячие блюда из казана и тандыра' },
    { id: 'deserty', title: 'Десерты', subtitle: 'Сладкое завершение вечера' },
    { id: 'napitki', title: 'Напитки', subtitle: 'Чай, лимонады и компоты' }
  ];

  const banquetDishes = [
    { id: 'tashkent-salad', category: 'zakuski', name: 'Салат «Ташкент»', price: 350, image: image('photo-1546069901-ba9599a7e63c'), portion: '1 порция', description: 'Свежие овощи, нежная телятина и ореховый соус.' },
    { id: 'achichuk', category: 'zakuski', name: 'Ачичук', price: 190, image: dishes[15].image, portion: '1 порция', description: 'Помидоры, огурец, лук, зелень и курдючное масло.' },
    { id: 'samosa', category: 'zakuski', name: 'Самса с бараниной', price: 160, image: dishes[12].image, portion: '1 шт.', description: 'Хрустящее слоёное тесто и сочная баранина.' },
    { id: 'plov-lamb', category: 'goryachee', name: 'Плов с ягнёнком', price: 430, image: dishes[7].image, portion: '1 порция', description: 'Рис-девзира, баранина, морковь и зира.' },
    { id: 'manti-classic', category: 'goryachee', name: 'Манты классические', price: 290, image: dishes[3].image, portion: '5 шт.', description: 'Говядина с бараниной, лук и чёрный перец.' },
    { id: 'lagman-classic', category: 'goryachee', name: 'Лагман классический', price: 390, image: dishes[0].image, portion: '1 порция', description: 'Говядина, домашняя лапша, томаты и зелень.' },
    { id: 'shashlyk-lamb', category: 'goryachee', name: 'Шашлык из баранины', price: 490, image: dishes[9].image, portion: '1 шампур', description: 'Баранина на углях, лук и лепёшка.' },
    { id: 'baklava', category: 'deserty', name: 'Пахлава', price: 190, image: dishes[14].image, portion: '1 порция', description: 'Слоёное тесто, орехи и фисташковый сироп.' },
    { id: 'green-tea', category: 'napitki', name: 'Зелёный чай', price: 120, image: dishes[18].image, portion: '1 чайник', description: 'Крупнолистовой чай, чайник на двоих.' },
    { id: 'lemonade', category: 'napitki', name: 'Домашний лимонад', price: 190, image: dishes[19].image, portion: '1 стакан', description: 'Лимон, мята, имбирь и газированная вода.' },
    { id: 'compote', category: 'napitki', name: 'Компот из сухофруктов', price: 160, image: dishes[20].image, portion: '1 стакан', description: 'Изюм, курага, яблоко и немного корицы.' }
  ];

  const branches = [
    { id: 'vostochny-dvor', name: 'Восточный двор', address: 'ул. Декабристов, 45', gastro: true },
    { id: 'lagmanich-center', name: 'Лагманыч · Центр', address: 'ул. Пушкина, 14', gastro: false }
  ];

  const weeklyMenu = {
    0: { breakfast: ['bf-manti-pumpkin'], lunch: ['bf-plov'] },
    1: { breakfast: ['bf-omlet'], lunch: ['bf-lagman'] },
    2: { breakfast: ['bf-syrniki'], lunch: ['bf-dimlama'] },
    3: { breakfast: ['bf-asyaka'], lunch: ['bf-shashlyk'] },
    4: { breakfast: ['bf-shakshuka'], lunch: ['bf-kazan-kabob'] },
    5: { breakfast: ['bf-kichiri'], lunch: ['bf-mastava-lunch'] },
    6: { breakfast: ['bf-mastava'], lunch: ['bf-chicken-plov'] }
  };

  const existingDishIds = new Set([...dishes, ...semiFinished, ...buffetDishes].map((dish) => dish.id));
  const allDishes = [...dishes, ...semiFinished, ...buffetDishes, ...banquetDishes.filter((dish) => !existingDishIds.has(dish.id))];

  function buildMainMenu() {
    const source = window.MainMenuData || {};
    const result = {};
    Object.entries(source).forEach(([category, items], categoryIndex) => {
      result[category] = (items || []).map((item, itemIndex) => ({
        ...item,
        id: `main-${categoryIndex}-${itemIndex}`
      }));
    });
    return result;
  }

  const initialMainMenu = buildMainMenu();
  const STORAGE_KEY = 'lagmanich_state_v2';
  const listeners = new Set();
  const broadcast = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('lagmanich-live') : null;

  const pad = (value) => String(value).padStart(2, '0');
  const dateKey = (date = new Date()) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const fromKey = (key) => new Date(`${key}T12:00:00`);
  const addDays = (date, amount) => {
    const next = new Date(date);
    next.setDate(next.getDate() + amount);
    return next;
  };
  const keyForOffset = (offset = 0) => dateKey(addDays(new Date(), offset));
  const startOfWeek = (date) => {
    const next = new Date(date);
    const day = next.getDay();
    next.setDate(next.getDate() - (day === 0 ? 6 : day - 1));
    next.setHours(12, 0, 0, 0);
    return next;
  };
  const money = (value) => `${new Intl.NumberFormat('ru-RU').format(value)} ₽`;

  function createInitialState() {
    const stock = {};
    allDishes.forEach((dish) => { stock[dish.id] = true; });
    return {
      version: 2,
      cart: [],
      mainMenu: initialMainMenu,
      lastOrderId: null,
      orders: [
        {
          id: 'ЛГ-1048', date: dateKey(), time: '12:40', type: 'current', status: 'new',
          customer: 'Алексей М.', phone: '+7 999 124-58-12', fulfillment: 'delivery',
          address: 'ул. Пушкина, 14, кв. 28',
          items: [{ id: 'plov-classic', qty: 2, price: 360 }, { id: 'green-tea', qty: 1, price: 120 }],
          total: 840, createdAt: new Date().toISOString()
        },
        {
          id: 'ЛГ-1049', date: dateKey(), time: '13:15', type: 'current', status: 'cooking',
          customer: 'Динара К.', phone: '+7 916 702-11-09', fulfillment: 'pickup',
          items: [{ id: 'manti-classic', qty: 2, price: 290 }, { id: 'achichuk', qty: 1, price: 190 }],
          total: 770, createdAt: new Date().toISOString()
        },
        {
          id: 'ЛГ-1050', date: keyForOffset(1), time: '09:30', type: 'preorder', status: 'new',
          customer: 'Игорь С.', phone: '+7 903 455-80-32', fulfillment: 'pickup',
          items: [{ id: 'bf-omlet', qty: 2, price: 250 }, { id: 'green-tea', qty: 1, price: 120 }],
          total: 620, createdAt: new Date().toISOString()
        }
      ],
      banquetRequests: [],
      banquetCart: {},
      profile: {
        name: '', phone: '', email: '', birthday: '', address: '',
        notifications: { orders: true, buffet: true, offers: false }
      },
      fulfillment: 'pickup',
      pickupBranchId: 'vostochny-dvor',
      stock,
      weeklyMenu,
      overrides: {},
      admins: [
        { id: 'admin-1', name: 'Азиз Каримов', phone: '+7 999 100-20-30', role: 'owner', active: true },
        { id: 'admin-2', name: 'Мария Соколова', phone: '+7 916 320-45-67', role: 'admin', active: true }
      ],
      adminSession: 'admin-1'
    };
  }

  function loadState() {
    const initial = createInitialState();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
        return initial;
      }
      const parsed = JSON.parse(raw);
      return {
        ...initial,
        ...parsed,
        mainMenu: parsed.mainMenu && typeof parsed.mainMenu === 'object' ? parsed.mainMenu : initial.mainMenu,
        profile: { ...initial.profile, ...(parsed.profile || {}), notifications: { ...initial.profile.notifications, ...((parsed.profile || {}).notifications || {}) } },
        stock: { ...initial.stock, ...(parsed.stock || {}) },
        weeklyMenu: { ...initial.weeklyMenu, ...(parsed.weeklyMenu || {}) },
        admins: Array.isArray(parsed.admins) ? parsed.admins : initial.admins,
        orders: Array.isArray(parsed.orders) ? parsed.orders : initial.orders,
        banquetRequests: Array.isArray(parsed.banquetRequests) ? parsed.banquetRequests : initial.banquetRequests,
        banquetCart: parsed.banquetCart && typeof parsed.banquetCart === 'object' ? parsed.banquetCart : {},
        cart: Array.isArray(parsed.cart) ? parsed.cart : []
      };
    } catch (error) {
      return initial;
    }
  }

  function notify() {
    listeners.forEach((listener) => listener());
  }

  function saveState(state) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    notify();
    if (broadcast) broadcast.postMessage({ type: 'lagmanich-state', state });
  }

  function subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  if (broadcast) {
    broadcast.onmessage = (event) => {
      if (event.data && event.data.type === 'lagmanich-state') notify();
    };
  }
  window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEY) notify();
  });

  const getDish = (id) => allDishes.find((dish) => dish.id === id) || null;
  const isAvailable = (state, id) => state.stock[id] !== false;
  const normalizeDishIds = (value) => {
    if (Array.isArray(value)) return value.filter(Boolean);
    return value ? [value] : [];
  };
  const getDayMenu = (state, key) => {
    const day = fromKey(key).getDay();
    const override = state.overrides[key];
    const recurring = state.weeklyMenu[day] || weeklyMenu[day];
    const overrideBreakfast = normalizeDishIds(override && override.breakfast);
    const overrideLunch = normalizeDishIds(override && override.lunch);
    return {
      breakfast: overrideBreakfast.length ? overrideBreakfast : normalizeDishIds(recurring.breakfast),
      lunch: overrideLunch.length ? overrideLunch : normalizeDishIds(recurring.lunch),
      hasOverride: Boolean(override && (overrideBreakfast.length || overrideLunch.length))
    };
  };

  window.LagmanichData = { categories, dishes, semiFinished, buffetDishes, banquetCategories, banquetDishes, branches, weeklyMenu, allDishes };
  window.LagmanichStore = {
    STORAGE_KEY,
    dateKey, fromKey, addDays, keyForOffset, startOfWeek, money, pad,
    createInitialState, loadState, saveState, subscribe, getDish, isAvailable, getDayMenu
  };
})();
