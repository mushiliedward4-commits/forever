const defaultProducts = [
  {
    id: 1,
    name: 'Forever Aloe Vera Gel',
    description: 'A pure and soothing aloe blend that supports hydration and everyday wellness.',
    benefits: 'Helps support natural wellness and comfort.',
    image: 'images/aloevera-gel.svg'
  },
  {
    id: 2,
    name: 'Forever Arctic Sea',
    description: 'A nutritional supplement made to support heart health and daily vitality.',
    benefits: 'Rich in omega support and healthy lifestyle habits.',
    image: 'images/arctic-sea.svg'
  },
  {
    id: 3,
    name: 'Forever Bee Honey',
    description: 'A naturally sourced supplement with a comforting taste and wellness focus.',
    benefits: 'Supports a balanced routine with a natural ingredient profile.',
    image: 'images/bee-honey.svg'
  }
];

function renderProductActions(container) {
  const products = getProducts();
  if (!container) {
    return;
  }

  container.querySelectorAll('.add-to-cart').forEach((button) => button.addEventListener('click', () => {
    const productId = Number(button.dataset.productId);
    const product = products.find((item) => item.id === productId);
    if (product) {
      const result = addToCart(product);
      if (result.ok) {
        updateCartUI();
        updateAuthUI();
        document.querySelector('#cart-status').textContent = `${product.name} added to cart.`;
      } else {
        document.querySelector('#cart-status').textContent = result.message;
      }
    }
  }));
}

function getProducts() {
  const storedProducts = localStorage.getItem('foreverProducts');
  return storedProducts ? JSON.parse(storedProducts) : defaultProducts;
}

function saveProducts(products) {
  localStorage.setItem('foreverProducts', JSON.stringify(products));
}

function renderProducts(container) {
  const products = getProducts();
  if (!container) {
    return;
  }

  if (!products.length) {
    container.innerHTML = '<p>No products yet. Add one from the admin page.</p>';
    return;
  }

  container.innerHTML = products.map(product => `
    <article class="product-card">
      <img src="${product.image}" alt="${product.name}">
      <div class="product-content">
        <h3>${product.name}</h3>
        <p>${product.description}</p>
        <p><strong>Benefits:</strong> ${product.benefits}</p>
        <div class="product-actions">
          <button class="add-to-cart" data-product-id="${product.id}" type="button">Add to cart</button>
          <span class="cart-badge">0</span>
        </div>
      </div>
    </article>
  `).join('');

  renderProductActions(container);
}

function renderAdminProducts() {
  const list = document.querySelector('#admin-products-list');
  if (!list) {
    return;
  }

  const products = getProducts();

  if (!products.length) {
    list.innerHTML = '<p>No products yet.</p>';
    return;
  }

  list.innerHTML = products.map(product => `
    <div class="admin-product-item">
      <strong>${product.name}</strong>
      <div class="admin-product-actions">
        <button type="button" data-edit-id="${product.id}">Edit</button>
        <button type="button" class="secondary-action" data-delete-id="${product.id}">Delete</button>
      </div>
    </div>
  `).join('');
}

function populateEditForm(product) {
  const form = document.querySelector('#product-form');
  if (!form) {
    return;
  }

  document.querySelector('#product-id').value = product.id;
  document.querySelector('#product-name').value = product.name;
  document.querySelector('#product-description').value = product.description;
  document.querySelector('#product-benefits').value = product.benefits;
  document.querySelector('#image-url').value = product.image;
  document.querySelector('#image-upload').value = '';
  document.querySelector('.status').textContent = 'Editing product.';
}

function resetForm() {
  const form = document.querySelector('#product-form');
  if (!form) {
    return;
  }

  form.reset();
  document.querySelector('#product-id').value = '';
  document.querySelector('.status').textContent = '';
}

function setupAdminForm() {
  const form = document.querySelector('#product-form');
  const status = document.querySelector('.status');
  const cancelEdit = document.querySelector('#cancel-edit');

  if (!form) {
    return;
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const id = document.querySelector('#product-id').value;
    const name = document.querySelector('#product-name').value.trim();
    const description = document.querySelector('#product-description').value.trim();
    const benefits = document.querySelector('#product-benefits').value.trim();
    const imageUrlInput = document.querySelector('#image-url').value.trim();
    const imageUpload = document.querySelector('#image-upload');

    const products = getProducts();

    const readFileAsDataUrl = (file) => new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

    if (!name || !description || !benefits) {
      status.textContent = 'Please complete all fields.';
      return;
    }

    let image = imageUrlInput || 'images/placeholder-product.svg';

    if (imageUpload && imageUpload.files && imageUpload.files[0]) {
      image = await readFileAsDataUrl(imageUpload.files[0]);
    }

    if (id) {
      const index = products.findIndex(product => product.id === Number(id));
      if (index !== -1) {
        products[index] = { ...products[index], name, description, benefits, image };
        saveProducts(products);
        resetForm();
        status.textContent = 'Product updated successfully.';
      }
    } else {
      products.unshift({
        id: Date.now(),
        name,
        description,
        benefits,
        image
      });

      saveProducts(products);
      resetForm();
      status.textContent = 'Product added successfully.';
    }

    renderAdminProducts();
    if (document.querySelector('[data-products-container]')) {
      renderProducts(document.querySelector('[data-products-container]'));
    }
  });

  cancelEdit.addEventListener('click', () => {
    resetForm();
    status.textContent = 'Edit cancelled.';
  });

  document.addEventListener('click', (event) => {
    const editButton = event.target.closest('[data-edit-id]');
    const deleteButton = event.target.closest('[data-delete-id]');

    if (editButton) {
      const product = getProducts().find(item => item.id === Number(editButton.dataset.editId));
      if (product) {
        populateEditForm(product);
      }
    }

    if (deleteButton) {
      const productId = Number(deleteButton.dataset.deleteId);
      const updatedProducts = getProducts().filter(product => product.id !== productId);
      saveProducts(updatedProducts);
      renderAdminProducts();
      if (document.querySelector('[data-products-container]')) {
        renderProducts(document.querySelector('[data-products-container]'));
      }
      status.textContent = 'Product deleted.';
    }
  });
}

function updateCartUI() {
  const cartItems = document.querySelector('#cart-items');
  const cartStatus = document.querySelector('#cart-status');
  if (!cartItems) {
    return;
  }

  const items = getCartItems();
  if (!items.length) {
    cartItems.innerHTML = '<p>Your cart is empty.</p>';
    return;
  }

  cartItems.innerHTML = items.map((item) => `
    <div class="cart-item">
      <span>${item.name} × ${item.quantity}</span>
      <strong>${item.quantity}</strong>
    </div>
  `).join('');

  if (cartStatus) {
    cartStatus.textContent = '';
  }
}

function updateAuthUI() {
  const status = document.querySelector('#account-status');
  const button = document.querySelector('#account-toggle');
  const adminLink = document.querySelector('#admin-nav-link');
  const user = getCurrentUser();

  if (status) {
    status.textContent = user ? `Hi, ${user.username}` : 'Guest';
  }

  if (button) {
    button.textContent = user ? 'Logout' : 'Login';
  }

  if (adminLink) {
    adminLink.classList.toggle('hidden', !user || user.role !== 'admin');
  }

  document.querySelectorAll('.cart-badge').forEach((badge) => {
    const count = (getCartItems() || []).reduce((total, item) => total + (item.quantity || 1), 0);
    badge.textContent = count;
  });
}

function openAuthModal() {
  const modal = document.querySelector('#auth-modal');
  if (modal) {
    modal.classList.remove('hidden');
  }
}

function closeAuthModal() {
  const modal = document.querySelector('#auth-modal');
  if (modal) {
    modal.classList.add('hidden');
  }
}

function setupAuthFlow() {
  const toggle = document.querySelector('#account-toggle');
  const close = document.querySelector('#close-auth');
  const switchMode = document.querySelector('#switch-auth-mode');
  const form = document.querySelector('#auth-form');
  const title = document.querySelector('#auth-title');
  const subtitle = document.querySelector('#auth-subtitle');
  const nameField = document.querySelector('#auth-name');
  const emailField = document.querySelector('#auth-email');
  let isRegistering = false;

  if (!toggle) {
    return;
  }

  const user = getCurrentUser();
  if (user) {
    updateAuthUI();
  }

  toggle.addEventListener('click', () => {
    if (getCurrentUser()) {
      logoutUser();
      updateAuthUI();
      return;
    }
    openAuthModal();
  });

  close.addEventListener('click', closeAuthModal);
  switchMode.addEventListener('click', () => {
    isRegistering = !isRegistering;
    title.textContent = isRegistering ? 'Create account' : 'Login';
    subtitle.textContent = isRegistering ? 'Create a new account to shop and manage orders.' : 'Welcome back. Sign in to continue.';
    nameField.classList.toggle('hidden', !isRegistering);
    emailField.classList.toggle('hidden', !isRegistering);
    switchMode.textContent = isRegistering ? 'Back to login' : 'Create account';
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const username = document.querySelector('#auth-username').value.trim();
    const password = document.querySelector('#auth-password').value.trim();
    const name = document.querySelector('#auth-name').value.trim();
    const email = document.querySelector('#auth-email').value.trim();

    if (isRegistering) {
      const result = registerUser({ username, password, name, email });
      if (result.ok) {
        updateAuthUI();
        closeAuthModal();
      } else {
        alert(result.message);
      }
    } else {
      const result = loginUser(username, password);
      if (result.ok) {
        updateAuthUI();
        closeAuthModal();
      } else {
        alert(result.message);
      }
    }
  });
}

function setupCheckout() {
  const buyButton = document.querySelector('#buy-now');
  const cartStatus = document.querySelector('#cart-status');

  if (!buyButton) {
    return;
  }

  buyButton.addEventListener('click', () => {
    const currentUser = getCurrentUser();
    if (!currentUser) {
      cartStatus.textContent = 'Please log in first.';
      return;
    }

    const orderResult = placeOrder();
    if (!orderResult.ok) {
      cartStatus.textContent = orderResult.message;
      return;
    }

    const settings = getSettings();
    const productsText = (orderResult.order.items || []).map((item) => `${item.name} x${item.quantity}`).join(', ');
    const userName = currentUser.username || 'customer';
    const whatsappUrl = `https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent((settings.message || 'Hello! I would like to purchase these products.') + '\n\nCustomer: ' + userName + '\nItems: ' + productsText)}`;
    window.open(whatsappUrl, '_blank', 'noopener');
    cartStatus.textContent = 'Order placed. WhatsApp message opened.';
    updateCartUI();
  });
}

function setupAdminSettings() {
  const saveButton = document.querySelector('#save-settings');
  const numberInput = document.querySelector('#whatsapp-number');
  const messageInput = document.querySelector('#whatsapp-message');
  const status = document.querySelector('#settings-status');

  if (!saveButton) {
    return;
  }

  const settings = getSettings();
  if (numberInput) {
    numberInput.value = settings.whatsappNumber || '';
  }
  if (messageInput) {
    messageInput.value = settings.message || '';
  }

  saveButton.addEventListener('click', () => {
    const user = getCurrentUser();
    if (!user || user.role !== 'admin') {
      status.textContent = 'Only the admin account can change these settings.';
      return;
    }
    saveSettings({ whatsappNumber: numberInput.value.trim(), message: messageInput.value.trim() });
    status.textContent = 'WhatsApp settings saved.';
  });
}

function renderActivityLog() {
  const log = document.querySelector('#activity-log');
  if (!log) {
    return;
  }

  const activities = getActivities();
  log.innerHTML = activities.map((activity) => `
    <div class="cart-item">
      <span>${activity.message}</span>
      <small>${new Date(activity.createdAt).toLocaleString()}</small>
    </div>
  `).join('');
}

function protectAdminPage() {
  const isAdminPage = window.location.pathname.includes('admin.html');
  const user = getCurrentUser();

  if (isAdminPage && (!user || user.role !== 'admin')) {
    window.location.replace('index.html');
    return false;
  }

  return true;
}

window.addEventListener('DOMContentLoaded', () => {
  if (!protectAdminPage()) {
    return;
  }

  const productsContainer = document.querySelector('[data-products-container]');
  renderProducts(productsContainer);
  setupAdminForm();
  renderAdminProducts();
  setupAuthFlow();
  updateAuthUI();
  updateCartUI();
  setupCheckout();
  setupAdminSettings();
  renderActivityLog();
});
