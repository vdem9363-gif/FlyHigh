-- =============================================
-- БАЗА ДАННЫХ ИНТЕРНЕТ-МАГАЗИНА FLYHIGH
-- =============================================

-- Включение поддержки внешних ключей
PRAGMA foreign_keys = ON;

-- =============================================
-- 1. ТАБЛИЦА ПОЛЬЗОВАТЕЛЕЙ
-- =============================================
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    name TEXT NOT NULL,
    phone TEXT,
    role TEXT DEFAULT 'user' CHECK(role IN ('user', 'admin')),
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    last_login DATETIME,
    reset_token TEXT,
    reset_token_expiry DATETIME
);

-- Индексы для быстрого поиска
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);

-- =============================================
-- 2. ТАБЛИЦА КАТЕГОРИЙ ТОВАРОВ
-- =============================================
CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT,
    parent_id INTEGER,
    sort_order INTEGER DEFAULT 0,
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (parent_id) REFERENCES categories(id) ON DELETE SET NULL
);

-- =============================================
-- 3. ТАБЛИЦА ТОВАРОВ
-- =============================================
CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    old_price DECIMAL(10,2),
    category_id INTEGER,
    brand TEXT,
    image_url TEXT,
    images TEXT, -- JSON массив изображений
    sizes TEXT, -- JSON массив размеров
    colors TEXT, -- JSON массив цветов
    stock INTEGER DEFAULT 0,
    is_new INTEGER DEFAULT 0,
    is_bestseller INTEGER DEFAULT 0,
    rating DECIMAL(2,1) DEFAULT 0,
    reviews_count INTEGER DEFAULT 0,
    views_count INTEGER DEFAULT 0,
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
);

CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_products_brand ON products(brand);
CREATE INDEX idx_products_price ON products(price);
CREATE INDEX idx_products_is_new ON products(is_new);
CREATE INDEX idx_products_is_bestseller ON products(is_bestseller);

-- =============================================
-- 4. ТАБЛИЦА ТОВАРОВ В КОРЗИНЕ (ВРЕМЕННАЯ)
-- =============================================
CREATE TABLE IF NOT EXISTS cart_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    session_id TEXT,
    product_id INTEGER NOT NULL,
    size TEXT,
    color TEXT,
    quantity INTEGER NOT NULL DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE INDEX idx_cart_user ON cart_items(user_id);
CREATE INDEX idx_cart_session ON cart_items(session_id);
CREATE INDEX idx_cart_product ON cart_items(product_id);

-- =============================================
-- 5. ТАБЛИЦА ЗАКАЗОВ
-- =============================================
CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_number TEXT UNIQUE NOT NULL,
    user_id INTEGER,
    session_id TEXT,
    status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded')),
    payment_method TEXT CHECK(payment_method IN ('card', 'cash', 'online')),
    payment_status TEXT DEFAULT 'pending' CHECK(payment_status IN ('pending', 'paid', 'failed', 'refunded')),
    delivery_method TEXT DEFAULT 'courier',
    delivery_address TEXT,
    delivery_city TEXT,
    delivery_postal_code TEXT,
    customer_name TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    customer_comment TEXT,
    subtotal DECIMAL(10,2) NOT NULL,
    delivery_price DECIMAL(10,2) DEFAULT 0,
    discount DECIMAL(10,2) DEFAULT 0,
    total DECIMAL(10,2) NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX idx_orders_user ON orders(user_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_order_number ON orders(order_number);
CREATE INDEX idx_orders_created ON orders(created_at);

-- =============================================
-- 6. ТАБЛИЦА ТОВАРОВ В ЗАКАЗЕ
-- =============================================
CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    product_name TEXT NOT NULL,
    product_price DECIMAL(10,2) NOT NULL,
    size TEXT,
    color TEXT,
    quantity INTEGER NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
);

CREATE INDEX idx_order_items_order ON order_items(order_id);

-- =============================================
-- 7. ТАБЛИЦА ОТЗЫВОВ
-- =============================================
CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL,
    user_id INTEGER,
    user_name TEXT NOT NULL,
    rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
    comment TEXT NOT NULL,
    is_approved INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX idx_reviews_product ON reviews(product_id);
CREATE INDEX idx_reviews_approved ON reviews(is_approved);

-- =============================================
-- 8. ТАБЛИЦА ПОДПИСЧИКОВ
-- =============================================
CREATE TABLE IF NOT EXISTS subscribers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_subscribers_email ON subscribers(email);

-- =============================================
-- 9. ТАБЛИЦА СООБЩЕНИЙ ИЗ ФОРМЫ СВЯЗИ
-- =============================================
CREATE TABLE IF NOT EXISTS contacts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    message TEXT NOT NULL,
    is_read INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_contacts_is_read ON contacts(is_read);

-- =============================================
-- 10. ТАБЛИЦА СЕССИЙ ДЛЯ БЕЗОПАСНОСТИ
-- =============================================
CREATE TABLE IF NOT EXISTS user_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    session_token TEXT UNIQUE NOT NULL,
    ip_address TEXT,
    user_agent TEXT,
    expires_at DATETIME NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_sessions_token ON user_sessions(session_token);
CREATE INDEX idx_sessions_expires ON user_sessions(expires_at);

-- =============================================
-- 11. ТАБЛИЦА НЕУДАЧНЫХ ПОПЫТОК ВХОДА (ЗАЩИТА ОТ БРУТФОРСА)
-- =============================================
CREATE TABLE IF NOT EXISTS login_attempts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT,
    ip_address TEXT,
    attempted_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_login_attempts_ip ON login_attempts(ip_address);
CREATE INDEX idx_login_attempts_email ON login_attempts(email);

-- =============================================
-- 12. ТАБЛИЦА УВЕДОМЛЕНИЙ
-- =============================================
CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT DEFAULT 'info',
    is_read INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- =============================================
-- ВСТАВКА НАЧАЛЬНЫХ ДАННЫХ
-- =============================================

-- Добавление администратора (пароль: Admin123!)
-- Хэш пароля: $2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi
INSERT OR IGNORE INTO users (email, password_hash, name, role) VALUES 
('admin@flyhigh.ru', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Администратор', 'admin');

-- Добавление категорий
INSERT OR IGNORE INTO categories (name, slug, sort_order) VALUES 
('Кроссовки', 'sneakers', 1),
('Кеды', 'sneakers-low', 2),
('Спортивная обувь', 'sports', 3),
('Аксессуары', 'accessories', 4),
('Мужская обувь', 'men', 5),
('Женская обувь', 'women', 6);

-- Добавление товаров
INSERT OR IGNORE INTO products (title, slug, price, old_price, category_id, brand, image_url, sizes, stock, is_new, is_bestseller, rating) VALUES 
('Nike Air Zoom', 'nike-air-zoom', 29990, 34990, 1, 'Nike', 'images/NIKE AIR ZOOM.png', '[39,40,41,42,43,44]', 50, 0, 1, 4.5),
('Adidas Ultraboost', 'adidas-ultraboost', 32990, 37990, 1, 'Adidas', 'images/Adidas Ultraboost.png', '[39,40,41,42,43,44]', 35, 1, 1, 4.8),
('Puma RS-X', 'puma-rsx', 23990, 26990, 1, 'Puma', 'images/Puma RS-X.png', '[39,40,41,42,43,44]', 40, 0, 0, 4.3),
('Reebok Aztec', 'reebok-aztec', 19990, 22990, 1, 'Reebok', 'images/REEBOK AZTEC.png', '[39,40,41,42,43,44]', 60, 0, 0, 4.2),
('Nike Air Max 2025', 'nike-air-max-2025', 34990, 39990, 1, 'Nike', 'images/Nike Air Max 2025.png', '[39,40,41,42,43,44]', 25, 1, 1, 4.9),
('Adidas NMD_S1', 'adidas-nmd-s1', 36990, 41990, 1, 'Adidas', 'images/Adidas NMD_S1.png', '[39,40,41,42,43,44]', 20, 1, 1, 4.7),
('Спортивные носки Nike', 'nike-sports-socks', 1990, 2490, 4, 'Nike', 'images/Спортивные носки Nike.jpg', '[]', 100, 0, 0, 4.4),
('Светящиеся шнурки', 'glowing-laces', 2490, 2990, 4, 'Generic', 'images/Светящиеся шнурки.jpeg', '[]', 80, 0, 0, 4.1),
('Nike Air Force 1 Women', 'nike-air-force-1-women', 27990, 31990, 6, 'Nike', 'images/Nike Air Force 1 Women.png', '[35,36,37,38,39,40]', 30, 0, 1, 4.6),
('Adidas Superstar Women', 'adidas-superstar-women', 24990, 28990, 6, 'Adidas', 'images/Adidas Superstar Women.png', '[35,36,37,38,39,40]', 25, 0, 0, 4.5),
('New Balance 574', 'new-balance-574', 21990, 24990, 5, 'New Balance', 'images/New Balance 574.jpg', '[39,40,41,42,43,44]', 45, 0, 0, 4.4),
('Asics Gel-Kayano', 'asics-gel-kayano', 25990, 29990, 3, 'Asics', 'images/Asics Gel-Kayano.jpg', '[39,40,41,42,43,44]', 30, 1, 0, 4.7);

-- =============================================
-- ТРИГГЕРЫ ДЛЯ АВТОМАТИЧЕСКОГО ОБНОВЛЕНИЯ
-- =============================================

-- Триггер для обновления updated_at в users
CREATE TRIGGER IF NOT EXISTS update_users_timestamp 
AFTER UPDATE ON users
BEGIN
    UPDATE users SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

-- Триггер для обновления updated_at в products
CREATE TRIGGER IF NOT EXISTS update_products_timestamp 
AFTER UPDATE ON products
BEGIN
    UPDATE products SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

-- Триггер для обновления updated_at в orders
CREATE TRIGGER IF NOT EXISTS update_orders_timestamp 
AFTER UPDATE ON orders
BEGIN
    UPDATE orders SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
END;

-- Триггер для обновления рейтинга товара при добавлении отзыва
CREATE TRIGGER IF NOT EXISTS update_product_rating
AFTER INSERT ON reviews
WHEN NEW.is_approved = 1
BEGIN
    UPDATE products SET 
        rating = (SELECT AVG(rating) FROM reviews WHERE product_id = NEW.product_id AND is_approved = 1),
        reviews_count = (SELECT COUNT(*) FROM reviews WHERE product_id = NEW.product_id AND is_approved = 1)
    WHERE id = NEW.product_id;
END;