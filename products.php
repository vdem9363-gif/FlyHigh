<?php
// =============================================
// API ТОВАРОВ
// =============================================

require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        handleGetProducts();
        break;
    case 'POST':
        if (!isAdmin()) {
            sendError('Доступ запрещён', 403);
        }
        handleCreateProduct();
        break;
    case 'PUT':
        if (!isAdmin()) {
            sendError('Доступ запрещён', 403);
        }
        handleUpdateProduct();
        break;
    case 'DELETE':
        if (!isAdmin()) {
            sendError('Доступ запрещён', 403);
        }
        handleDeleteProduct();
        break;
    default:
        sendError('Method not allowed', 405);
}

function handleGetProducts() {
    $db = Database::getInstance();
    
    $id = (int)($_GET['id'] ?? 0);
    $category = sanitizeInput($_GET['category'] ?? '');
    $brand = sanitizeInput($_GET['brand'] ?? '');
    $isNew = (int)($_GET['is_new'] ?? 0);
    $isBestseller = (int)($_GET['is_bestseller'] ?? 0);
    $limit = (int)($_GET['limit'] ?? 50);
    $offset = (int)($_GET['offset'] ?? 0);
    $sort = sanitizeInput($_GET['sort'] ?? 'created_at');
    $order = sanitizeInput($_GET['order'] ?? 'DESC');
    $minPrice = (float)($_GET['min_price'] ?? 0);
    $maxPrice = (float)($_GET['max_price'] ?? 0);
    $search = sanitizeInput($_GET['search'] ?? '');
    
    $sql = 'SELECT * FROM products WHERE is_active = 1';
    $params = [];
    
    if ($id > 0) {
        $sql .= ' AND id = ?';
        $params[] = $id;
        $stmt = $db->query($sql, $params);
        $product = $stmt->fetch();
        
        if ($product) {
            // Увеличение просмотров
            $db->query('UPDATE products SET views_count = views_count + 1 WHERE id = ?', [$id]);
            
            // Получение отзывов
            $stmt = $db->query(
                'SELECT * FROM reviews WHERE product_id = ? AND is_approved = 1 ORDER BY created_at DESC LIMIT 10',
                [$id]
            );
            $product['reviews'] = $stmt->fetchAll();
        }
        
        sendResponse(['success' => true, 'product' => $product]);
        return;
    }
    
    // Фильтрация
    if ($category) {
        $sql .= ' AND category_id = (SELECT id FROM categories WHERE slug = ?)';
        $params[] = $category;
    }
    
    if ($brand) {
        $sql .= ' AND brand = ?';
        $params[] = $brand;
    }
    
    if ($isNew) {
        $sql .= ' AND is_new = 1';
    }
    
    if ($isBestseller) {
        $sql .= ' AND is_bestseller = 1';
    }
    
    if ($minPrice > 0) {
        $sql .= ' AND price >= ?';
        $params[] = $minPrice;
    }
    
    if ($maxPrice > 0) {
        $sql .= ' AND price <= ?';
        $params[] = $maxPrice;
    }
    
    if ($search) {
        $sql .= ' AND (title LIKE ? OR brand LIKE ?)';
        $params[] = "%$search%";
        $params[] = "%$search%";
    }
    
    // Сортировка
    $allowedSort = ['price', 'created_at', 'title', 'rating', 'views_count'];
    $sort = in_array($sort, $allowedSort) ? $sort : 'created_at';
    $order = strtoupper($order) === 'ASC' ? 'ASC' : 'DESC';
    $sql .= " ORDER BY $sort $order";
    
    // Пагинация
    $sql .= ' LIMIT ? OFFSET ?';
    $params[] = $limit;
    $params[] = $offset;
    
    $stmt = $db->query($sql, $params);
    $products = $stmt->fetchAll();
    
    // Получение общего количества
    $countSql = str_replace('SELECT *', 'SELECT COUNT(*) as total', $sql);
    $countParams = array_slice($params, 0, -2);
    $stmt = $db->query($countSql, $countParams);
    $total = $stmt->fetch()['total'];
    
    sendResponse([
        'success' => true,
        'products' => $products,
        'pagination' => [
            'total' => $total,
            'limit' => $limit,
            'offset' => $offset,
            'pages' => ceil($total / $limit)
        ]
    ]);
}

function handleCreateProduct() {
    $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
    
    $title = sanitizeInput($data['title'] ?? '');
    $price = (float)($data['price'] ?? 0);
    $categoryId = (int)($data['category_id'] ?? 0);
    $brand = sanitizeInput($data['brand'] ?? '');
    $imageUrl = sanitizeInput($data['image_url'] ?? '');
    $sizes = json_encode($data['sizes'] ?? []);
    $stock = (int)($data['stock'] ?? 0);
    $isNew = (int)($data['is_new'] ?? 0);
    $isBestseller = (int)($data['is_bestseller'] ?? 0);
    
    if (empty($title) || $price <= 0 || $categoryId <= 0) {
        sendError('Заполните обязательные поля');
    }
    
    $slug = strtolower(trim(preg_replace('/[^a-z0-9-]+/', '-', $title), '-'));
    
    $db = Database::getInstance();
    
    try {
        $db->query(
            'INSERT INTO products (title, slug, price, category_id, brand, image_url, sizes, stock, is_new, is_bestseller)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [$title, $slug, $price, $categoryId, $brand, $imageUrl, $sizes, $stock, $isNew, $isBestseller]
        );
        
        sendResponse([
            'success' => true,
            'message' => 'Товар добавлен',
            'id' => $db->lastInsertId()
        ]);
    } catch (PDOException $e) {
        sendError('Ошибка при добавлении товара', 500);
    }
}

function handleUpdateProduct() {
    $id = (int)($_GET['id'] ?? 0);
    $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
    
    if ($id <= 0) {
        sendError('Не указан ID товара');
    }
    
    $fields = [];
    $params = [];
    
    $allowed = ['title', 'price', 'category_id', 'brand', 'image_url', 'sizes', 'stock', 'is_new', 'is_bestseller', 'description'];
    
    foreach ($allowed as $field) {
        if (isset($data[$field])) {
            $fields[] = "$field = ?";
            $value = $field === 'sizes' ? json_encode($data[$field]) : $data[$field];
            $params[] = $value;
        }
    }
    
    if (empty($fields)) {
        sendError('Нет данных для обновления');
    }
    
    $params[] = $id;
    $sql = 'UPDATE products SET ' . implode(', ', $fields) . ' WHERE id = ?';
    
    $db = Database::getInstance();
    
    try {
        $db->query($sql, $params);
        sendResponse(['success' => true, 'message' => 'Товар обновлён']);
    } catch (PDOException $e) {
        sendError('Ошибка при обновлении товара', 500);
    }
}

function handleDeleteProduct() {
    $id = (int)($_GET['id'] ?? 0);
    
    if ($id <= 0) {
        sendError('Не указан ID товара');
    }
    
    $db = Database::getInstance();
    
    try {
        $db->query('UPDATE products SET is_active = 0 WHERE id = ?', [$id]);
        sendResponse(['success' => true, 'message' => 'Товар удалён']);
    } catch (PDOException $e) {
        sendError('Ошибка при удалении товара', 500);
    }
}