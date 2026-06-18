// ============================================
// FLYHIGH - ПОЛНЫЙ JS ФАЙЛ
// ============================================

// ========== НАСТРОЙКИ ==========
let offlineUsers = JSON.parse(localStorage.getItem('flyhigh_users') || '[]');
let offlineCurrentUser = JSON.parse(localStorage.getItem('flyhigh_current_user') || 'null');
let cart = [];

// ========== КОРЗИНА ==========
function loadCart() {
    const saved = localStorage.getItem('flyhigh_cart');
    if (saved) {
        try {
            cart = JSON.parse(saved);
        } catch(e) { 
            cart = [];
        }
    }
    updateCartUI();
}

function saveCart() {
    localStorage.setItem('flyhigh_cart', JSON.stringify(cart));
    updateCartUI();
}

function updateCartUI() {
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    const totalPrice = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    document.querySelectorAll('#cart-count, #modal-cart-count').forEach(el => {
        if (el) el.textContent = totalItems;
    });
    
    const totalEl = document.getElementById('cart-total');
    if (totalEl) totalEl.textContent = `Итого: ${totalPrice.toLocaleString('ru-RU')} ₽`;
    
    const cartModal = document.getElementById('cart-modal');
    if (cartModal && cartModal.style.display === 'flex') {
        renderCartItems();
    }
}

function addToCart(id, title, price, size = null) {
    id = parseInt(id);
    price = parseInt(price);
    
    const existingIndex = cart.findIndex(item => item.id === id && item.size === size);
    
    if (existingIndex !== -1) {
        cart[existingIndex].quantity += 1;
    } else {
        cart.push({ id, title, price, size, quantity: 1, addedAt: new Date().toISOString() });
    }
    
    saveCart();
    showNotification(`${title}${size ? ` (размер ${size})` : ''} добавлен в корзину!`);
}

function removeFromCart(id, size) {
    id = parseInt(id);
    const index = cart.findIndex(item => item.id === id && item.size === size);
    if (index !== -1) {
        cart.splice(index, 1);
        saveCart();
        showNotification('Товар удалён из корзины');
    }
}

function changeQuantity(id, size, delta) {
    id = parseInt(id);
    const index = cart.findIndex(item => item.id === id && item.size === size);
    if (index !== -1) {
        const newQty = cart[index].quantity + delta;
        if (newQty <= 0) {
            removeFromCart(id, size);
        } else {
            cart[index].quantity = newQty;
            saveCart();
        }
    }
}

function renderCartItems() {
    const container = document.getElementById('cart-items');
    if (!container) return;
    
    if (cart.length === 0) {
        container.innerHTML = `
            <div class="empty-cart-message">
                <div style="font-size: 48px;">🛒</div>
                <p>Корзина пуста</p>
                <button class="btn" onclick="document.getElementById('cart-modal').style.display='none'; window.location.href='collection.html'" style="margin-top:15px;">Перейти в каталог →</button>
            </div>
        `;
        return;
    }
    
    container.innerHTML = cart.map(item => `
        <div class="cart-item">
            <div class="cart-item-info">
                <div class="cart-item-title">${escapeHtml(item.title)}</div>
                <div class="cart-item-details">
                    <span class="cart-item-price">${item.price.toLocaleString('ru-RU')} ₽</span>
                    ${item.size ? `<span style="color:#e50914;margin-left:8px;">Размер: ${item.size}</span>` : ''}
                    <span style="margin-left:8px;">× ${item.quantity}</span>
                    <span style="margin-left:8px;font-weight:bold;">= ${(item.price * item.quantity).toLocaleString('ru-RU')} ₽</span>
                </div>
            </div>
            <div class="cart-item-controls">
                <button class="cart-btn qty-minus" data-id="${item.id}" data-size="${item.size || ''}">−</button>
                <span style="min-width:30px;text-align:center;">${item.quantity}</span>
                <button class="cart-btn qty-plus" data-id="${item.id}" data-size="${item.size || ''}">+</button>
                <button class="cart-btn remove-item" data-id="${item.id}" data-size="${item.size || ''}" style="background:#ff3b30;">🗑️</button>
            </div>
        </div>
    `).join('');
    
    attachCartEvents();
    
    if (!document.querySelector('.payment-methods') && document.querySelector('.cart-buttons')) {
        addPaymentSelectionToCart();
    }
}

function attachCartEvents() {
    document.querySelectorAll('.qty-minus').forEach(btn => {
        btn.addEventListener('click', () => changeQuantity(btn.dataset.id, btn.dataset.size || null, -1));
    });
    document.querySelectorAll('.qty-plus').forEach(btn => {
        btn.addEventListener('click', () => changeQuantity(btn.dataset.id, btn.dataset.size || null, 1));
    });
    document.querySelectorAll('.remove-item').forEach(btn => {
        btn.addEventListener('click', () => removeFromCart(btn.dataset.id, btn.dataset.size || null));
    });
}

function showNotification(message) {
    const notif = document.createElement('div');
    notif.className = 'cart-notification';
    notif.innerHTML = `<span>🛒</span> ${escapeHtml(message)}`;
    document.body.appendChild(notif);
    setTimeout(() => notif.remove(), 3000);
}

function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[m] || m));
}

// ========== АВТОМАТИЧЕСКАЯ ПОДСВЕТКА ТЕМНЫХ КРОССОВОК ==========
class DarkShoeLighting {
    
    static async getImageBrightness(imgElement) {
        return new Promise((resolve) => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            
            const width = imgElement.naturalWidth || imgElement.width;
            const height = imgElement.naturalHeight || imgElement.height;
            
            if (width === 0 || height === 0) {
                resolve(128);
                return;
            }
            
            canvas.width = width;
            canvas.height = height;
            
            try {
                ctx.drawImage(imgElement, 0, 0, width, height);
                const imageData = ctx.getImageData(0, 0, width, height);
                const data = imageData.data;
                
                let totalBrightness = 0;
                let pixels = 0;
                
                for (let i = 0; i < data.length; i += 4) {
                    const brightness = (data[i] + data[i+1] + data[i+2]) / 3;
                    totalBrightness += brightness;
                    pixels++;
                }
                
                const avgBrightness = totalBrightness / pixels;
                resolve(avgBrightness);
                
            } catch(e) {
                console.warn('Не удалось определить яркость:', e);
                resolve(128);
            }
        });
    }
    
    static async applySmartLighting(imgElement) {
        const wrapper = imgElement.closest('.image-wrapper');
        if (!wrapper) return;
        
        if (!imgElement.complete) {
            await new Promise(resolve => { imgElement.onload = resolve; imgElement.onerror = resolve; });
        }
        
        const brightness = await this.getImageBrightness(imgElement);
        
        if (brightness < 100) {
            console.log(`💡 Кроссовки темные (яркость: ${Math.round(brightness)}), добавляем подсветку`);
            imgElement.classList.add('dark-shoe');
        } else {
            console.log(`☀️ Кроссовки светлые (яркость: ${Math.round(brightness)}), подсветка не нужна`);
        }
    }
    
    static processAllImages() {
        document.querySelectorAll('.card .image-wrapper img').forEach(img => {
            if (!img.dataset.lightingProcessed) {
                img.dataset.lightingProcessed = 'true';
                this.applySmartLighting(img);
            }
        });
    }
}

// ========== УМНАЯ ОБРАБОТКА ИЗОБРАЖЕНИЙ ==========
class SmartImageProcessor {
    
    static async analyzeImage(imgElement) {
        return new Promise((resolve) => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            
            canvas.width = imgElement.naturalWidth || imgElement.width;
            canvas.height = imgElement.naturalHeight || imgElement.height;
            
            if (canvas.width === 0 || canvas.height === 0) {
                resolve({ hasTransparency: false, isMostlyWhite: false, isMostlyDark: false });
                return;
            }
            
            try {
                ctx.drawImage(imgElement, 0, 0, canvas.width, canvas.height);
                const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                const pixels = imageData.data;
                
                let transparentPixels = 0;
                let whitePixels = 0;
                let blackPixels = 0;
                
                for (let i = 0; i < pixels.length; i += 4) {
                    const alpha = pixels[i + 3];
                    const r = pixels[i];
                    const g = pixels[i + 1];
                    const b = pixels[i + 2];
                    
                    if (alpha < 255) transparentPixels++;
                    if (r > 240 && g > 240 && b > 240) whitePixels++;
                    if (r < 50 && g < 50 && b < 50) blackPixels++;
                }
                
                const totalPixels = pixels.length / 4;
                resolve({
                    hasTransparency: transparentPixels / totalPixels > 0.01,
                    isMostlyWhite: whitePixels / totalPixels > 0.3,
                    isMostlyDark: blackPixels / totalPixels > 0.3
                });
            } catch(e) {
                resolve({ hasTransparency: false, isMostlyWhite: false, isMostlyDark: false });
            }
        });
    }
    
    static async applySmartStyles(imgElement) {
        const wrapper = imgElement.closest('.image-wrapper');
        if (!wrapper) return;
        
        if (!imgElement.complete) {
            await new Promise(resolve => { imgElement.onload = resolve; imgElement.onerror = resolve; });
        }
        
        try {
            const analysis = await this.analyzeImage(imgElement);
            
            if (analysis.hasTransparency) {
                imgElement.classList.add('has-transparency', 'glow-effect');
                wrapper.style.background = 'radial-gradient(circle at center, #2a2a2a 0%, #0d0d0d 100%)';
            }
            
            if (analysis.isMostlyWhite) imgElement.classList.add('bg-white');
            if (analysis.isMostlyDark && !analysis.hasTransparency) imgElement.classList.add('bg-dark');
            
        } catch(e) { console.warn('Ошибка анализа:', e); }
    }
    
    static processAllProductImages() {
        document.querySelectorAll('.card .image-wrapper img').forEach(img => {
            if (!img.dataset.processed) {
                img.dataset.processed = 'true';
                this.applySmartStyles(img);
            }
        });
    }
}

// ========== УДАЛЕНИЕ ФОНА (ДЛЯ АДМИНА) ==========
function isAdmin() {
    const currentUser = JSON.parse(localStorage.getItem('flyhigh_current_user') || 'null');
    if (currentUser && currentUser.email === 'admin@flyhigh.ru') return true;
    if (currentUser && currentUser.role === 'admin') return true;
    return false;
}

class BackgroundRemover {
    
    static smartRemoveBackground(imgElement) {
        console.log('🖼️ Удаление фона...');
        
        if (!imgElement.complete) {
            showNotification('Подождите загрузки картинки');
            return null;
        }
        
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        let width = imgElement.naturalWidth || imgElement.width;
        let height = imgElement.naturalHeight || imgElement.height;
        
        if (width === 0 || height === 0) {
            showNotification('❌ Не удалось получить размеры');
            return null;
        }
        
        canvas.width = width;
        canvas.height = height;
        
        try {
            ctx.drawImage(imgElement, 0, 0, width, height);
            const imageData = ctx.getImageData(0, 0, width, height);
            const data = imageData.data;
            
            const corners = [
                [data[0], data[1], data[2]],
                [data[(width - 1) * 4], data[(width - 1) * 4 + 1], data[(width - 1) * 4 + 2]],
                [data[(height - 1) * width * 4], data[(height - 1) * width * 4 + 1], data[(height - 1) * width * 4 + 2]],
                [data[(height * width - 1) * 4], data[(height * width - 1) * 4 + 1], data[(height * width - 1) * 4 + 2]]
            ];
            
            const bgColor = corners.reduce((sum, c) => [sum[0]+c[0]/4, sum[1]+c[1]/4, sum[2]+c[2]/4], [0,0,0]);
            
            for (let i = 0; i < data.length; i += 4) {
                const distance = Math.sqrt(
                    Math.pow(data[i] - bgColor[0], 2) +
                    Math.pow(data[i+1] - bgColor[1], 2) +
                    Math.pow(data[i+2] - bgColor[2], 2)
                );
                if (distance < 40) data[i+3] = 0;
            }
            
            ctx.putImageData(imageData, 0, 0);
            imgElement.src = canvas.toDataURL('image/png');
            imgElement.classList.add('has-transparency', 'glow-effect');
            
            showNotification('✨ Фон удален!');
            return true;
            
        } catch(e) {
            console.error('Ошибка:', e);
            showNotification('❌ Ошибка при удалении фона');
            return null;
        }
    }
    
    static addRemoveBackgroundButtons() {
        if (!isAdmin()) return;
        
        document.querySelectorAll('.card').forEach(card => {
            const imgWrapper = card.querySelector('.image-wrapper');
            const img = card.querySelector('img');
            
            if (imgWrapper && img && !card.querySelector('.admin-remove-bg-btn')) {
                const btn = document.createElement('button');
                btn.innerHTML = '🧹 Удалить фон';
                btn.className = 'admin-remove-bg-btn';
                
                btn.addEventListener('click', async (e) => {
                    e.stopPropagation();
                    btn.innerHTML = '⏳ Обработка...';
                    setTimeout(() => {
                        BackgroundRemover.smartRemoveBackground(img);
                        btn.innerHTML = '✅ Готово!';
                        setTimeout(() => { btn.innerHTML = '🧹 Удалить фон'; }, 2000);
                    }, 100);
                });
                
                imgWrapper.appendChild(btn);
            }
        });
    }
}

// ========== ПЛАТЕЖИ И QR-КОДЫ ==========
const paymentMethods = [
    { id: 'card', name: 'Банковская карта', icon: 'fa-credit-card', description: 'Visa, MasterCard, МИР', badge: 'Без комиссии', qrEnabled: false },
    { id: 'sbp', name: 'СБП (Система быстрых платежей)', icon: 'fa-mobile-alt', description: 'Оплата по QR-коду', badge: 'Мгновенно', qrEnabled: true },
    { id: 'crypto', name: 'Криптовалюта', icon: 'fa-bitcoin', description: 'USDT, BTC, ETH', badge: 'Скидка 5%', qrEnabled: true },
    { id: 'cash', name: 'Наличные при получении', icon: 'fa-money-bill', description: 'Оплата курьеру', badge: 'При получении', qrEnabled: false }
];

let selectedPaymentMethod = null;
let qrInterval = null;

function generatePaymentQR(orderData) {
    const transactionId = 'TX' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).substring(2,6).toUpperCase();
    const qrOrderNumber = Math.floor(100000 + Math.random() * 900000);
    
    if (selectedPaymentMethod === 'sbp') {
        return {
            type: 'sbp',
            bankId: '100000000003',
            merchantId: 'FLYHIGH001',
            orderId: qrOrderNumber,
            amount: orderData.total,
            transactionId: transactionId,
            orderNumber: orderData.orderNumber
        };
    } else if (selectedPaymentMethod === 'crypto') {
        return {
            type: 'crypto',
            currency: 'USDT (TRC20)',
            address: 'TXLAQ63Xg1NAzckPwKHvX7nTsG7GkqXBZ',
            amount: (orderData.total / 90).toFixed(2),
            network: 'TRC20',
            memo: transactionId,
            transactionId: transactionId
        };
    }
    
    return {
        type: 'payment',
        merchantId: 'FLYHIGH',
        orderId: orderData.orderNumber,
        amount: orderData.total,
        transactionId: transactionId
    };
}

function createQRCode(data, elementId) {
    const container = document.getElementById(elementId);
    if (!container) return;
    
    container.innerHTML = '';
    
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const size = 220;
    canvas.width = size;
    canvas.height = size;
    
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, size, size);
    
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, size - 8, size - 8);
    
    const drawMarker = (x, y) => {
        ctx.fillStyle = '#000000';
        ctx.fillRect(x, y, 40, 40);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(x + 6, y + 6, 28, 28);
        ctx.fillStyle = '#000000';
        ctx.fillRect(x + 12, y + 12, 16, 16);
    };
    
    drawMarker(8, 8);
    drawMarker(size - 48, 8);
    drawMarker(8, size - 48);
    
    const gridSize = 25;
    const cellSize = (size - 20) / gridSize;
    
    const dataString = JSON.stringify(data);
    let seed = 0;
    for (let i = 0; i < dataString.length; i++) seed += dataString.charCodeAt(i);
    
    for (let row = 0; row < gridSize; row++) {
        for (let col = 0; col < gridSize; col++) {
            const isTopMarker = (col < 6 && row < 6);
            const isRightMarker = (col > gridSize - 7 && row < 6);
            const isBottomMarker = (col < 6 && row > gridSize - 7);
            
            if (!isTopMarker && !isRightMarker && !isBottomMarker) {
                const pseudoRandom = (seed + row * gridSize + col) % 2;
                if (pseudoRandom === 0) {
                    ctx.fillStyle = '#000000';
                    ctx.fillRect(8 + col * cellSize, 8 + row * cellSize, cellSize - 1, cellSize - 1);
                }
            }
        }
    }
    
    const logoSize = 40;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(size/2 - logoSize/2, size/2 - logoSize/2, logoSize, logoSize);
    ctx.fillStyle = '#e50914';
    ctx.font = `bold ${logoSize - 10}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FH', size/2, size/2);
    
    container.appendChild(canvas);
    return canvas;
}

function showQRPaymentModal(orderData) {
    const qrData = generatePaymentQR(orderData);
    
    let qrModal = document.getElementById('qr-payment-modal');
    if (!qrModal) {
        qrModal = document.createElement('div');
        qrModal.id = 'qr-payment-modal';
        qrModal.className = 'modal qr-modal';
        qrModal.innerHTML = `
            <div class="modal-content">
                <span class="close" id="close-qr-modal">&times;</span>
                <h2><i class="fas fa-qrcode"></i> Оплата заказа</h2>
                <div class="qr-container">
                    <div class="qr-code" id="qr-code-container"></div>
                    <div class="qr-amount" id="qr-amount"></div>
                    <div class="qr-details" id="qr-details"></div>
                    <div class="qr-status waiting" id="qr-status">
                        <i class="fas fa-clock"></i> Ожидание оплаты...
                    </div>
                    <div class="countdown-timer" id="countdown-timer"></div>
                    <button class="copy-qr-btn" id="copy-payment-data">
                        <i class="fas fa-copy"></i> Скопировать данные
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(qrModal);
        
        document.getElementById('close-qr-modal')?.addEventListener('click', () => {
            if (qrInterval) clearInterval(qrInterval);
            qrModal.style.display = 'none';
        });
        
        qrModal.addEventListener('click', (e) => {
            if (e.target === qrModal) {
                if (qrInterval) clearInterval(qrInterval);
                qrModal.style.display = 'none';
            }
        });
    }
    
    document.getElementById('qr-amount').innerHTML = `${qrData.amount.toLocaleString('ru-RU')} ₽`;
    
    let detailsHtml = '';
    if (selectedPaymentMethod === 'sbp') {
        detailsHtml = `
            <p><span>💳 Способ:</span><span>СБП</span></p>
            <p><span>🔢 Заказ:</span><span>${qrData.orderId}</span></p>
            <p><span>🆔 Транзакция:</span><span>${qrData.transactionId}</span></p>
        `;
    } else if (selectedPaymentMethod === 'crypto') {
        detailsHtml = `
            <p><span>🪙 Валюта:</span><span>${qrData.currency}</span></p>
            <p><span>📍 Кошелек:</span><span style="font-size:11px;">${qrData.address}</span></p>
            <p><span>💰 Сумма:</span><span>${qrData.amount} USDT</span></p>
            <p><span>📝 Мемо:</span><span>${qrData.memo}</span></p>
        `;
    }
    document.getElementById('qr-details').innerHTML = detailsHtml;
    
    createQRCode(qrData, 'qr-code-container');
    
    let timeLeft = 900;
    const timerElement = document.getElementById('countdown-timer');
    
    if (qrInterval) clearInterval(qrInterval);
    
    qrInterval = setInterval(() => {
        timeLeft--;
        const minutes = Math.floor(timeLeft / 60);
        const seconds = timeLeft % 60;
        timerElement.innerHTML = `${minutes.toString().padStart(2,'0')}:${seconds.toString().padStart(2,'0')}`;
        
        if (timeLeft <= 0) {
            clearInterval(qrInterval);
            const statusDiv = document.getElementById('qr-status');
            statusDiv.innerHTML = '<i class="fas fa-times-circle"></i> Время оплаты истекло';
            statusDiv.style.background = 'rgba(220,53,69,0.2)';
            statusDiv.style.color = '#dc3545';
        }
    }, 1000);
    
    setTimeout(() => {
        const statusDiv = document.getElementById('qr-status');
        if (statusDiv && timeLeft > 0) {
            statusDiv.innerHTML = '<i class="fas fa-check-circle"></i> Оплата получена!';
            statusDiv.style.background = 'rgba(40,167,69,0.2)';
            statusDiv.style.color = '#28a745';
            setTimeout(() => {
                if (qrInterval) clearInterval(qrInterval);
                qrModal.style.display = 'none';
                alert('✅ Оплата прошла успешно! Заказ оформлен.');
                cart = [];
                saveCart();
                renderCartItems();
                document.getElementById('cart-modal').style.display = 'none';
            }, 2000);
        }
    }, 5000);
    
    qrModal.style.display = 'flex';
}

function addPaymentSelectionToCart() {
    const cartButtons = document.querySelector('.cart-buttons');
    if (!cartButtons || document.querySelector('.payment-methods')) return;
    
    const paymentHtml = `
        <div class="payment-methods">
            <div class="payment-title">
                <i class="fas fa-credit-card"></i> Способ оплаты
            </div>
            <div class="payment-options">
                ${paymentMethods.map(method => `
                    <div class="payment-option" data-payment-id="${method.id}">
                        <div class="payment-option-icon">
                            <i class="fas ${method.icon}"></i>
                        </div>
                        <div class="payment-option-info">
                            <div class="payment-option-name">${method.name}</div>
                            <div class="payment-option-desc">${method.description}</div>
                        </div>
                        <div class="payment-option-badge">${method.badge}</div>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
    
    cartButtons.insertAdjacentHTML('beforebegin', paymentHtml);
    
    document.querySelectorAll('.payment-option').forEach(opt => {
        opt.addEventListener('click', () => {
            document.querySelectorAll('.payment-option').forEach(o => o.classList.remove('selected'));
            opt.classList.add('selected');
            selectedPaymentMethod = opt.dataset.paymentId;
        });
    });
}

function setupPaymentCheckout() {
    const checkoutBtn = document.getElementById('checkout');
    if (!checkoutBtn) return;
    
    const newBtn = checkoutBtn.cloneNode(true);
    checkoutBtn.parentNode.replaceChild(newBtn, checkoutBtn);
    
    newBtn.addEventListener('click', () => {
        if (cart.length === 0) {
            alert('Корзина пуста');
            return;
        }
        
        if (!selectedPaymentMethod) {
            alert('Выберите способ оплаты');
            return;
        }
        
        const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const orderNumber = 'FLY' + Date.now().toString().slice(-8);
        const method = paymentMethods.find(m => m.id === selectedPaymentMethod);
        
        if (method && method.qrEnabled) {
            showQRPaymentModal({ orderNumber, total });
        } else {
            if (confirm(`Оформить заказ на сумму ${total.toLocaleString('ru-RU')} ₽?\nСпособ: ${method?.name}`)) {
                alert(`✅ ЗАКАЗ #${orderNumber} ОФОРМЛЕН!\nСпасибо за покупку!`);
                cart = [];
                saveCart();
                renderCartItems();
                document.getElementById('cart-modal').style.display = 'none';
            }
        }
    });
}

function addTestQRButton() {
    if (document.querySelector('.test-qr-btn')) return;
    
    const btn = document.createElement('button');
    btn.className = 'test-qr-btn';
    btn.innerHTML = '🧪 Тест QR-кода';
    btn.onclick = () => {
        selectedPaymentMethod = 'sbp';
        showQRPaymentModal({ orderNumber: 'TEST' + Date.now(), total: 2990 });
    };
    document.body.appendChild(btn);
}

// ========== ОФЛАЙН-АВТОРИЗАЦИЯ ==========
function offlineRegister(name, email, password) {
    if (offlineUsers.find(u => u.email === email)) {
        alert('❌ Пользователь уже существует');
        return false;
    }
    offlineUsers.push({ id: Date.now(), name, email, password, role: email === 'admin@flyhigh.ru' ? 'admin' : 'user' });
    localStorage.setItem('flyhigh_users', JSON.stringify(offlineUsers));
    alert('✅ Регистрация успешна!');
    return true;
}

function offlineLogin(email, password) {
    const user = offlineUsers.find(u => u.email === email && u.password === password);
    if (user) {
        offlineCurrentUser = user;
        localStorage.setItem('flyhigh_current_user', JSON.stringify(user));
        alert(`✅ Добро пожаловать, ${user.name}!`);
        updateAuthUI();
        
        if (user.email === 'admin@flyhigh.ru') {
            setTimeout(() => BackgroundRemover.addRemoveBackgroundButtons(), 500);
        }
        return true;
    }
    alert('❌ Неверный email или пароль');
    return false;
}

function offlineLogout() {
    offlineCurrentUser = null;
    localStorage.removeItem('flyhigh_current_user');
    alert('✅ Выход выполнен');
    updateAuthUI();
    location.reload();
}

function updateAuthUI() {
    const user = JSON.parse(localStorage.getItem('flyhigh_current_user') || 'null');
    const loginBtn = document.getElementById('login-btn');
    const registerBtn = document.getElementById('register-btn');
    
    if (user) {
        if (loginBtn) loginBtn.textContent = user.name;
        if (registerBtn) {
            registerBtn.textContent = 'Выйти';
            const newBtn = registerBtn.cloneNode(true);
            registerBtn.parentNode.replaceChild(newBtn, registerBtn);
            newBtn.addEventListener('click', () => offlineLogout());
        }
    } else {
        if (loginBtn) loginBtn.textContent = 'Вход';
        if (registerBtn) registerBtn.textContent = 'Регистрация';
        initAuthButtons();
    }
}

// ========== ИНИЦИАЛИЗАЦИЯ ==========
function initAddToCartButtons() {
    document.querySelectorAll('.add-to-cart-btn').forEach(btn => {
        const newBtn = btn.cloneNode(true);
        btn.parentNode.replaceChild(newBtn, btn);
        
        newBtn.addEventListener('click', function(e) {
            e.preventDefault();
            const id = this.dataset.id;
            const title = this.dataset.title;
            const price = parseInt(this.dataset.price);
            let size = this.dataset.selectedSize;
            
            if (!size) {
                const selectedSizeBtn = this.closest('.card')?.querySelector('.size-btn.selected');
                if (selectedSizeBtn) size = selectedSizeBtn.dataset.size;
            }
            
            if (this.closest('.card')?.querySelector('.size-selector') && !size) {
                alert('Пожалуйста, выберите размер');
                return;
            }
            
            const originalText = this.innerHTML;
            this.disabled = true;
            this.innerHTML = '✓ Добавлено!';
            addToCart(id, title, price, size);
            setTimeout(() => { this.disabled = false; this.innerHTML = originalText; }, 1000);
        });
    });
}

function initSizeSelectors() {
    document.querySelectorAll('.size-selector').forEach(selector => {
        const productId = selector.dataset.productId;
        const addBtn = document.querySelector(`.add-to-cart-btn[data-id="${productId}"]`);
        const sizeInfo = document.getElementById(`size-info-${productId}`);
        
        selector.querySelectorAll('.size-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                selector.querySelectorAll('.size-btn').forEach(b => b.classList.remove('selected'));
                btn.classList.add('selected');
                if (addBtn) {
                    addBtn.dataset.selectedSize = btn.dataset.size;
                    addBtn.disabled = false;
                    if (sizeInfo) {
                        sizeInfo.innerHTML = `Выбран размер: ${btn.dataset.size}`;
                        sizeInfo.style.color = '#28a745';
                    }
                }
            });
        });
    });
}

function initModals() {
    const openCartBtn = document.getElementById('open-cart');
    if (openCartBtn) {
        openCartBtn.addEventListener('click', () => {
            renderCartItems();
            document.getElementById('cart-modal').style.display = 'flex';
        });
    }
    
    const closeCartBtn = document.getElementById('close-cart');
    if (closeCartBtn) {
        closeCartBtn.addEventListener('click', () => {
            document.getElementById('cart-modal').style.display = 'none';
        });
    }
    
    document.querySelectorAll('.modal .close').forEach(btn => {
        btn.addEventListener('click', () => {
            const modal = btn.closest('.modal');
            if (modal) modal.style.display = 'none';
        });
    });
    
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.style.display = 'none';
        });
    });
    
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            document.querySelectorAll('.modal').forEach(m => m.style.display = 'none');
        }
    });
    
    document.querySelectorAll('.toggle-password').forEach(btn => {
        btn.addEventListener('click', () => {
            const input = btn.closest('.password-group')?.querySelector('input');
            if (input) {
                input.type = input.type === 'password' ? 'text' : 'password';
                btn.textContent = input.type === 'password' ? '👁️' : '👁️‍🗨️';
            }
        });
    });
}

function initAuthButtons() {
    const loginBtn = document.getElementById('login-btn');
    const registerBtn = document.getElementById('register-btn');
    
    if (loginBtn) {
        const newBtn = loginBtn.cloneNode(true);
        loginBtn.parentNode.replaceChild(newBtn, loginBtn);
        newBtn.addEventListener('click', () => openModal('login-modal'));
    }
    
    if (registerBtn) {
        const newBtn = registerBtn.cloneNode(true);
        registerBtn.parentNode.replaceChild(newBtn, registerBtn);
        newBtn.addEventListener('click', () => openModal('register-modal'));
    }
    
    const adminLink = document.getElementById('admin-login-link');
    if (adminLink) {
        adminLink.addEventListener('click', (e) => {
            e.preventDefault();
            closeModal('login-modal');
            openModal('admin-modal');
        });
    }
}

function openModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.style.display = 'flex';
}

function closeModal(id) {
    const modal = typeof id === 'string' ? document.getElementById(id) : id;
    if (modal) modal.style.display = 'none';
}

function initForms() {
    const registerForm = document.getElementById('register-form');
    if (registerForm) {
        registerForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('register-name')?.value;
            const email = document.getElementById('register-email')?.value;
            const password = document.getElementById('register-password')?.value;
            offlineRegister(name, email, password);
            closeModal('register-modal');
        });
    }
    
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const email = document.getElementById('login-email')?.value;
            const password = document.getElementById('login-password')?.value;
            offlineLogin(email, password);
            closeModal('login-modal');
        });
    }
    
    const adminForm = document.getElementById('admin-form');
    if (adminForm) {
        adminForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const email = document.getElementById('admin-email')?.value;
            const password = document.getElementById('admin-password')?.value;
            if (email === 'admin@flyhigh.ru' && password === 'Admin123!') {
                alert('Добро пожаловать, администратор!');
                closeModal('admin-modal');
                offlineLogin('admin@flyhigh.ru', 'Admin123!');
            } else {
                alert('Неверный email или пароль');
            }
        });
    }
    
    const subscribeForms = ['subscribe-form', 'footer-subscribe'];
    subscribeForms.forEach(id => {
        const form = document.getElementById(id);
        if (form) {
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                const email = form.querySelector('input[type="email"]')?.value;
                if (email && email.includes('@')) {
                    let subs = JSON.parse(localStorage.getItem('flyhigh_subscribers') || '[]');
                    if (!subs.includes(email)) subs.push(email);
                    localStorage.setItem('flyhigh_subscribers', JSON.stringify(subs));
                    alert('✅ Вы подписались на рассылку!');
                    form.reset();
                } else {
                    alert('Введите корректный email');
                }
            });
        }
    });
    
    const contactForm = document.getElementById('contact-us-form');
    if (contactForm) {
        contactForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('contact-name')?.value;
            const email = document.getElementById('contact-email')?.value;
            const phone = document.getElementById('contact-phone')?.value;
            const message = document.getElementById('contact-message')?.value;
            let msgs = JSON.parse(localStorage.getItem('flyhigh_messages') || '[]');
            msgs.push({ id: Date.now(), name, email, phone, message, date: new Date().toISOString() });
            localStorage.setItem('flyhigh_messages', JSON.stringify(msgs));
            alert('✅ Сообщение отправлено!');
            e.target.reset();
        });
    }
}

function initFilters() {
    document.querySelectorAll('[data-filter]').forEach(btn => {
        btn.addEventListener('click', () => {
            const filter = btn.dataset.filterType || btn.dataset.filter;
            if (filter === 'all') window.location.href = 'collection.html';
            else if (filter === 'shoes') window.location.href = 'collection.html?filter=shoes';
            else if (filter === 'accessories') window.location.href = 'collection.html?filter=accessories';
        });
    });
}

function initMap() {
    const address = 'г. Миасс, ул. Мамина-Сибиряка, 37';
    const encodedAddress = encodeURIComponent(address);
    const mapUrls = {
        google: `https://www.google.com/maps/search/?api=1&query=${encodedAddress}`,
        yandex: `https://yandex.ru/maps/?text=${encodedAddress}`,
        '2gis': `https://2gis.ru/search/${encodedAddress}`
    };
    
    function openMapChoice() {
        document.getElementById('map-choice-modal').style.display = 'flex';
    }
    
    function closeMapChoice() {
        document.getElementById('map-choice-modal').style.display = 'none';
    }
    
    function openMap(service) {
        if (mapUrls[service]) window.open(mapUrls[service], '_blank');
        closeMapChoice();
    }
    
    document.getElementById('open-map-google')?.addEventListener('click', () => openMap('google'));
    document.getElementById('open-map-yandex')?.addEventListener('click', () => openMap('yandex'));
    document.getElementById('open-map-2gis')?.addEventListener('click', () => openMap('2gis'));
    document.getElementById('open-map-icon')?.addEventListener('click', (e) => { e.preventDefault(); openMapChoice(); });
    document.getElementById('address-button')?.addEventListener('click', openMapChoice);
    document.getElementById('close-map-choice')?.addEventListener('click', closeMapChoice);
    document.getElementById('copy-address-btn')?.addEventListener('click', () => {
        navigator.clipboard.writeText(address).then(() => alert('✅ Адрес скопирован'));
    });
    
    document.querySelectorAll('.map-choice-btn').forEach(btn => {
        btn.addEventListener('click', () => openMap(btn.dataset.map));
    });
    
    document.getElementById('map-choice-modal')?.addEventListener('click', (e) => {
        if (e.target === document.getElementById('map-choice-modal')) closeMapChoice();
    });
}

function initFooterNotifications() {
    function showFooterNotification(message) {
        const old = document.querySelector('.footer-notification');
        if (old) old.remove();
        const notification = document.createElement('div');
        notification.className = 'footer-notification';
        notification.innerHTML = `<div><i class="fas fa-info-circle" style="color:#e50914;"></i> ${message}<button style="background:none;border:none;color:#888;cursor:pointer;margin-left:10px;">&times;</button></div>`;
        document.body.appendChild(notification);
        notification.querySelector('button').addEventListener('click', () => notification.remove());
        setTimeout(() => { if (notification.parentNode) notification.remove(); }, 5000);
    }
    
    document.querySelectorAll('.footer-link, .social-link').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const msg = link.dataset.message;
            if (msg) showFooterNotification(msg);
        });
    });
}

// ========== ЗАПУСК ==========
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 FlyHigh загружен');
    
    loadCart();
    initAddToCartButtons();
    initSizeSelectors();
    initModals();
    initAuthButtons();
    initForms();
    initFilters();
    initMap();
    initFooterNotifications();
    updateAuthUI();
    
    document.getElementById('show-more-btn')?.addEventListener('click', () => {
        window.location.href = 'collection.html';
    });
    
    setTimeout(() => {
        SmartImageProcessor.processAllProductImages();
        DarkShoeLighting.processAllImages();
        
        if (isAdmin()) {
            BackgroundRemover.addRemoveBackgroundButtons();
        }
        
        addPaymentSelectionToCart();
        setupPaymentCheckout();
        addTestQRButton();
    }, 500);
});

window.addToCart = addToCart;
window.updateCartUI = updateCartUI;
window.initAddToCartButtons = initAddToCartButtons;
window.initSizeSelectors = initSizeSelectors;
window.processAllImages = () => {
    SmartImageProcessor.processAllProductImages();
    DarkShoeLighting.processAllImages();
};
window.isAdmin = isAdmin;