const STORAGE_KEYS = {
  users: 'foreverUsers',
  currentUser: 'foreverCurrentUser',
  settings: 'foreverSettings',
  activity: 'foreverActivity'
};

function getDefaultAdminUser() {
  return {
    id: 1,
    username: 'admin',
    password: 'admin123',
    name: 'Administrator',
    email: 'edwardmushili1@gmail.com',
    role: 'admin',
    cart: [],
    orders: [],
    createdAt: new Date().toISOString()
  };
}

function loadState() {
  const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.users) || 'null');
  const currentUser = JSON.parse(localStorage.getItem(STORAGE_KEYS.currentUser) || 'null');
  const settings = JSON.parse(localStorage.getItem(STORAGE_KEYS.settings) || 'null');
  const activities = JSON.parse(localStorage.getItem(STORAGE_KEYS.activity) || 'null');

  return {
    users: users || [getDefaultAdminUser()],
    currentUser,
    settings: settings || {
      whatsappNumber: '',
      message: 'Hello! I would like to purchase these products.'
    },
    activities: activities || []
  };
}

function saveState(state) {
  localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(state.users));
  localStorage.setItem(STORAGE_KEYS.currentUser, JSON.stringify(state.currentUser));
  localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(state.settings));
  localStorage.setItem(STORAGE_KEYS.activity, JSON.stringify(state.activities));
}

function ensureInitialState() {
  const state = loadState();

  if (!state.users.length) {
    state.users = [getDefaultAdminUser()];
  }

  if (!state.users.some((user) => user.role === 'admin')) {
    state.users.unshift(getDefaultAdminUser());
  }

  if (state.currentUser) {
    const currentUser = state.users.find((user) => user.id === state.currentUser.id || user.username === state.currentUser.username);
    if (currentUser) {
      state.currentUser = { ...currentUser, cart: state.currentUser.cart || currentUser.cart || [], orders: state.currentUser.orders || currentUser.orders || [] };
    }
  }

  saveState(state);
  return state;
}

function getUsers() {
  return ensureInitialState().users;
}

function getCurrentUser() {
  return ensureInitialState().currentUser;
}

function setCurrentUser(user) {
  const state = ensureInitialState();
  const matchingUser = state.users.find((item) => item.id === user.id || item.username === user.username);
  const nextUser = matchingUser ? { ...matchingUser, ...user, cart: user.cart || matchingUser.cart || [], orders: user.orders || matchingUser.orders || [] } : user;

  state.currentUser = nextUser;
  state.users = state.users.map((item) => item.id === nextUser.id ? nextUser : item);
  saveState(state);
  return nextUser;
}

function logoutUser() {
  const state = ensureInitialState();
  state.currentUser = null;
  saveState(state);
  return true;
}

function addActivity(message) {
  const state = ensureInitialState();
  state.activities.unshift({
    id: Date.now(),
    message,
    createdAt: new Date().toISOString()
  });
  saveState(state);
  return state.activities;
}

function registerUser(payload) {
  const state = ensureInitialState();
  const username = payload.username?.trim();
  const password = payload.password?.trim();

  if (!username || !password) {
    return { ok: false, message: 'Please enter a username and password.' };
  }

  if (state.users.some((user) => user.username.toLowerCase() === username.toLowerCase())) {
    return { ok: false, message: 'That username is already taken.' };
  }

  const newUser = {
    id: Date.now(),
    username,
    password,
    name: payload.name?.trim() || username,
    email: payload.email?.trim() || '',
    role: payload.role || 'user',
    cart: [],
    orders: [],
    createdAt: new Date().toISOString()
  };

  state.users.unshift(newUser);
  state.currentUser = newUser;
  saveState(state);
  addActivity(`${username} registered a new account.`);
  return { ok: true, user: newUser };
}

function loginUser(username, password) {
  const state = ensureInitialState();
  const user = state.users.find((item) => item.username.toLowerCase() === username.toLowerCase() && item.password === password);

  if (!user) {
    return { ok: false, message: 'Invalid username or password.' };
  }

  state.currentUser = { ...user, cart: user.cart || [], orders: user.orders || [] };
  saveState(state);
  addActivity(`${user.username} logged in.`);
  return { ok: true, user: state.currentUser };
}

function getSettings() {
  return ensureInitialState().settings;
}

function saveSettings(settings) {
  const state = ensureInitialState();
  state.settings = { ...state.settings, ...settings };
  saveState(state);
  return state.settings;
}

function addToCart(product) {
  const state = ensureInitialState();
  if (!state.currentUser) {
    return { ok: false, message: 'Please log in before adding products to the cart.' };
  }

  const cart = state.currentUser.cart || [];
  const existingItem = cart.find((item) => item.id === product.id);

  if (existingItem) {
    existingItem.quantity += 1;
  } else {
    cart.push({ ...product, quantity: 1 });
  }

  state.currentUser = { ...state.currentUser, cart };
  state.users = state.users.map((user) => user.id === state.currentUser.id ? state.currentUser : user);
  saveState(state);
  addActivity(`${state.currentUser.username} added ${product.name} to the cart.`);
  return { ok: true, cart };
}

function getCartItems() {
  return getCurrentUser()?.cart || [];
}

function clearCart() {
  const state = ensureInitialState();
  if (!state.currentUser) {
    return [];
  }

  state.currentUser = { ...state.currentUser, cart: [] };
  state.users = state.users.map((user) => user.id === state.currentUser.id ? state.currentUser : user);
  saveState(state);
  return [];
}

function placeOrder() {
  const state = ensureInitialState();
  if (!state.currentUser || !state.currentUser.cart?.length) {
    return { ok: false, message: 'Your cart is empty.' };
  }

  const order = {
    id: Date.now(),
    items: state.currentUser.cart,
    placedAt: new Date().toISOString()
  };

  const orders = state.currentUser.orders || [];
  orders.unshift(order);

  state.currentUser = { ...state.currentUser, cart: [], orders };
  state.users = state.users.map((user) => user.id === state.currentUser.id ? state.currentUser : user);
  saveState(state);
  addActivity(`${state.currentUser.username} placed an order.`);
  return { ok: true, order };
}

function getActivities() {
  return ensureInitialState().activities.slice(0, 8);
}
