// ============================================
// COLLECTION.HTML - СПИСОК ТОВАРОВ
// ============================================

const allProducts = [
  { id: 1, title: "Nike Air Zoom", price: 29990, category: "shoes men", image: "images/NIKE AIR ZOOM.png", sizes: [39,40,41,42,43,44] },
  { id: 2, title: "Adidas Ultraboost", price: 32990, category: "shoes men", image: "images/Adidas Ultraboost.png", sizes: [39,40,41,42,43,44] },
  { id: 3, title: "Puma RS-X", price: 23990, category: "shoes men", image: "images/Puma RS-X.png", sizes: [39,40,41,42,43,44] },
  { id: 4, title: "Reebok Aztec", price: 19990, category: "shoes men", image: "images/REEBOK AZTEC.png", sizes: [39,40,41,42,43,44] },
  { id: 5, title: "Спортивные носки Nike", price: 1990, category: "accessories", image: "images/Спортивные носки Nike.jpg", sizes: [] },
  { id: 6, title: "Светящиеся шнурки", price: 2490, category: "accessories", image: "images/Светящиеся шнурки.jpeg", sizes: [] },
  { id: 7, title: "Nike Air Force 1 Women", price: 27990, category: "shoes women", image: "images/Nike Air Force 1 Women.png", sizes: [35,36,37,38,39,40] },
  { id: 8, title: "Adidas Superstar Women", price: 24990, category: "shoes women", image: "images/Adidas Superstar Women.png", sizes: [35,36,37,38,39,40] },
  { id: 9, title: "New Balance 574", price: 21990, category: "shoes men", image: "images/New Balance 574.jpg", sizes: [39,40,41,42,43,44] },
  { id: 10, title: "Asics Gel-Kayano", price: 25990, category: "shoes men", image: "images/Asics Gel-Kayano.jpg", sizes: [39,40,41,42,43,44] },
  { id: 11, title: "Saucony Shadow 5000", price: 18990, category: "shoes men", image: "images/Saucony Shadow 5000.png", sizes: [39,40,41,42,43,44] },
  { id: 12, title: "Hoka One One Clifton", price: 27990, category: "shoes men", image: "images/Hoka One One Clifton.jpg", sizes: [39,40,41,42,43,44] },
  { id: 13, title: "Mizuno Wave Rider", price: 23990, category: "shoes men", image: "images/Mizuno Wave Rider.png", sizes: [39,40,41,42,43,44] },
  { id: 14, title: "Nike Air Max 2025", price: 34990, category: "shoes men", image: "images/Nike Air Max 2025.png", sizes: [39,40,41,42,43,44] },
  { id: 15, title: "Adidas NMD_S1", price: 36990, category: "shoes men", image: "images/Adidas NMD_S1.png", sizes: [39,40,41,42,43,44] },
  { id: 16, title: "Puma Future Rider", price: 26990, category: "shoes men", image: "images/Puma Future Rider.png", sizes: [39,40,41,42,43,44] },
  { id: 17, title: "New Balance 5740", price: 28990, category: "shoes men", image: "images/New Balance 5740.jpg", sizes: [39,40,41,42,43,44] },
  { id: 18, title: "Nike Air Zoom Women", price: 28990, category: "shoes women", image: "images/Nike Air Zoom Women.png", sizes: [35,36,37,38,39,40] },
  { id: 19, title: "Adidas Ultraboost Women", price: 31990, category: "shoes women", image: "images/Adidas Ultraboost Women.png", sizes: [35,36,37,38,39,40] },
  { id: 20, title: "Puma Cali Women", price: 20990, category: "shoes women", image: "images/Puma Cali Women.png", sizes: [35,36,37,38,39,40] },
  { id: 21, title: "Reebok Club C Women", price: 17990, category: "shoes women", image: "images/Reebok Club C Women.png", sizes: [35,36,37,38,39,40] },
  { id: 22, title: "Кепка Nike", price: 3490, category: "accessories", image: "images/Кепка Nike.png", sizes: [] },
  { id: 23, title: "Рюкзак Adidas", price: 4990, category: "accessories", image: "images/Рюкзак Adidas.jpg", sizes: [] },
  { id: 24, title: "Бутылка для воды", price: 1290, category: "accessories", image: "images/Бутылка для воды.jpeg", sizes: [] },
  { id: 25, title: "Кроссовки Jordan 1", price: 35990, category: "shoes men", image: "images/Кроссовки Jordan 1.jpeg", sizes: [39,40,41,42,43,44] },
  { id: 26, title: "Кроссовки Nike Dunk", price: 27990, category: "shoes men", image: "images/Кроссовки Nike Dunk.png", sizes: [39,40,41,42,43,44] },
  { id: 27, title: "Кроссовки Adidas Forum", price: 24990, category: "shoes men", image: "images/Кроссовки Adidas Forum.png", sizes: [39,40,41,42,43,44] },
  { id: 28, title: "Кроссовки Puma Suede", price: 18990, category: "shoes men", image: "images/Кроссовки Puma Suede.png", sizes: [39,40,41,42,43,44] }
];

let currentFilter = 'all';
let currentPage = 1;
const itemsPerPage = 12;

function filterProducts() {
  if (currentFilter === 'all') return allProducts;
  return allProducts.filter(p => p.category.includes(currentFilter));
}

function getPaginatedProducts() {
  const filtered = filterProducts();
  const start = (currentPage - 1) * itemsPerPage;
  return filtered.slice(start, start + itemsPerPage);
}

function getTotalPages() {
  return Math.ceil(filterProducts().length / itemsPerPage);
}

function renderProducts() {
  const container = document.getElementById('products-container');
  if (!container) return;
  
  const products = getPaginatedProducts();
  
  if (products.length === 0) {
    container.innerHTML = '<div style="text-align: center; padding: 50px;">Товаров не найдено</div>';
    return;
  }
  
  container.innerHTML = products.map(product => `
    <div class="card" data-category="${product.category}" data-product-id="${product.id}">
      <div class="image-wrapper">
        <img src="${product.image}" alt="${product.title}" 
             onerror="this.onerror=null; this.parentElement.innerHTML='<div class=\'placeholder-img\'><i class=\'fas fa-shoe-prints\'></i><span>${product.title}</span></div>'">
      </div>
      <h3>${product.title}</h3>
      <div class="price">${product.price.toLocaleString('ru-RU')} ₽</div>
      ${product.sizes && product.sizes.length > 0 ? `
        <div class="size-selector" data-product-id="${product.id}">
          ${product.sizes.map(size => `<button class="size-btn" data-size="${size}">${size}</button>`).join('')}
        </div>
        <div class="selected-size-info" id="size-info-${product.id}">Выберите размер</div>
      ` : '<div style="height: 50px;"></div>'}
      <button class="add-to-cart-btn" data-id="${product.id}" data-title="${product.title}" data-price="${product.price}" ${product.sizes && product.sizes.length > 0 ? 'disabled' : ''}>Добавить в корзину</button>
    </div>
  `).join('');
  
  if (typeof window.initAddToCartButtons === 'function') window.initAddToCartButtons();
  if (typeof window.initSizeSelectors === 'function') window.initSizeSelectors();
  if (typeof window.processAllProductImages === 'function') setTimeout(() => window.processAllProductImages(), 100);
}

function renderPagination() {
  const totalPages = getTotalPages();
  const paginationDiv = document.getElementById('pagination');
  if (!paginationDiv) return;
  
  if (totalPages <= 1) {
    paginationDiv.innerHTML = '';
    return;
  }
  
  let html = `<button class="page-number ${currentPage === 1 ? 'disabled' : ''}" data-page="${currentPage - 1}"><i class="fas fa-chevron-left"></i></button>`;
  
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || (i >= currentPage - 1 && i <= currentPage + 1)) {
      html += `<button class="page-number ${i === currentPage ? 'active' : ''}" data-page="${i}">${i}</button>`;
    } else if (i === currentPage - 2 || i === currentPage + 2) {
      html += `<span style="color: #666; padding: 10px;">...</span>`;
    }
  }
  
  html += `<button class="page-number ${currentPage === totalPages ? 'disabled' : ''}" data-page="${currentPage + 1}"><i class="fas fa-chevron-right"></i></button>`;
  paginationDiv.innerHTML = html;
  
  paginationDiv.querySelectorAll('.page-number').forEach(btn => {
    btn.addEventListener('click', () => {
      const page = parseInt(btn.dataset.page);
      if (page && page >= 1 && page <= totalPages) {
        currentPage = page;
        renderProducts();
        renderPagination();
        window.scrollTo({ top: document.getElementById('products').offsetTop - 100, behavior: 'smooth' });
      }
    });
  });
}

// ФИЛЬТРЫ
document.querySelectorAll('.filters .btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filters .btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    currentPage = 1;
    renderProducts();
    renderPagination();
  });
});

// ПАРАМЕТРЫ ИЗ URL
const urlParams = new URLSearchParams(window.location.search);
const filterParam = urlParams.get('filter');
if (filterParam && ['men', 'women', 'shoes', 'accessories'].includes(filterParam)) {
  currentFilter = filterParam;
  document.querySelectorAll('.filters .btn').forEach(btn => {
    if (btn.dataset.filter === filterParam) btn.classList.add('active');
    else btn.classList.remove('active');
  });
} else {
  document.querySelector('.filters .btn[data-filter="all"]')?.classList.add('active');
}

// ЗАПУСК
renderProducts();
renderPagination();