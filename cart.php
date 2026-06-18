<?php
// =============================================
// API КОРЗИНЫ
// =============================================

require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? '';

switch ($method) {
    case 'GET':
        handleGetCart();
        break;
    case 'POST':
        handleAddToCart();
        break;
    case 'PUT':
        handleUpdateCart();
        break;
    case 'DELETE':
        handleRemoveFromCart();
        break;
    default:
        sendError('Method not allowed', 405);
}

function getSessionId() {
    if (!isset($_COOKIE['cart_session'])) {
        $sessionId = bin2hex(random_bytes(16));
        setcookie('cart_session', $sessionId, time() + 2592000, '/', '', false, true);
        return $sessionId;
    }
    return $_COOKIE['cart_session'];
}

function handleGetCart() {
    $db = Database::getInstance();
    $userId = isAuthenticated() ? $_SESSION['user_id'] : null;
    $sessionId = getSessionId();
    
    $sql = 'SELECT ci.*, p.title, p.price as current_price, p.image_url 
            FROM cart_items ci 
            JOIN products p ON ci.product_id = p.id 
            WHERE (ci.user_id = ? OR (ci.session_id = ? AND ci.user_id IS NULL))';
    
    $stmt = $db->query($sql, [$userId, $sessionId]);
    $items = $stmt->fetchAll();
    
    $total = 0;
    foreach ($items as &$item) {
        $item['total'] = $item['quantity'] * $item['current_price'];
        $total += $item['total'];
    }
    
    sendResponse([
        'success' => true,
        'items' => $items,
        'total' => $total,
        'count' => count($items)
    ]);
}

function handleAddToCart() {
    $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
    
    $productId = (int)($data['product_id'] ?? 0);
    $quantity = (int)($data['quantity'] ?? 1);
    $size = sanitizeInput($data['size'] ?? '');
    $color = sanitizeInput($data['color'] ?? '');
    
    if ($productId <= 0) {
        sendError('Не указан товар');
    }
    
    if ($quantity < 1) {
        $quantity = 1;
    }
    
    $db = Database::getInstance();
    
    // Проверка наличия товара
    $stmt = $db->query('SELECT id, title, stock FROM products WHERE id = ? AND is_active = 1', [$productId]);
    $product = $stmt->fetch();
    
    if (!$product) {
        sendError('Товар не найден');
    }
    
    if ($product['stock'] < $quantity) {
        sendError('Недостаточно товара на складе');
    }
    
    $userId = isAuthenticated() ? $_SESSION['user_id'] : null;
    $sessionId = getSessionId();
    
    // Проверка существующего товара в корзине
    $stmt = $db->query(
        'SELECT id, quantity FROM cart_items 
         WHERE product_id = ? AND size = ? AND color = ? 
         AND ((user_id = ?) OR (session_id = ? AND user_id IS NULL))',
        [$productId, $size, $color, $userId, $sessionId]
    );
    $existing = $stmt->fetch();
    
    if ($existing) {
        $newQuantity = $existing['quantity'] + $quantity;
        $db->query(
            'UPDATE cart_items SET quantity = ?, updated_at = datetime("now") WHERE id = ?',
            [$newQuantity, $existing['id']]
        );
    } else {
        $db->query(
            'INSERT INTO cart_items (user_id, session_id, product_id, size, color, quantity) 
             VALUES (?, ?, ?, ?, ?, ?)',
            [$userId, $sessionId, $productId, $size, $color, $quantity]
        );
    }
    
    sendResponse([
        'success' => true,
        'message' => 'Товар добавлен в корзину'
    ]);
}

function handleUpdateCart() {
    $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
    
    $itemId = (int)($data['item_id'] ?? 0);
    $quantity = (int)($data['quantity'] ?? 0);
    
    if ($quantity <= 0) {
        handleRemoveFromCart($itemId);
        return;
    }
    
    $db = Database::getInstance();
    
    // Проверка прав на изменение
    $userId = isAuthenticated() ? $_SESSION['user_id'] : null;
    $sessionId = getSessionId();
    
    $stmt = $db->query(
        'SELECT ci.*, p.stock FROM cart_items ci 
         JOIN products p ON ci.product_id = p.id 
         WHERE ci.id = ? AND (ci.user_id = ? OR (ci.session_id = ? AND ci.user_id IS NULL))',
        [$itemId, $userId, $sessionId]
    );
    $item = $stmt->fetch();
    
    if (!$item) {
        sendError('Товар не найден в корзине', 404);
    }
    
    if ($item['stock'] < $quantity) {
        sendError('Недостаточно товара на складе');
    }
    
    $db->query('UPDATE cart_items SET quantity = ?, updated_at = datetime("now") WHERE id = ?', [$quantity, $itemId]);
    
    sendResponse([
        'success' => true,
        'message' => 'Количество обновлено'
    ]);
}

function handleRemoveFromCart($itemId = null) {
    $itemId = $itemId ?: (int)($_GET['id'] ?? 0);
    
    if ($itemId <= 0) {
        $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
        $itemId = (int)($data['item_id'] ?? 0);
    }
    
    if ($itemId <= 0) {
        sendError('Не указан товар для удаления');
    }
    
    $db = Database::getInstance();
    $userId = isAuthenticated() ? $_SESSION['user_id'] : null;
    $sessionId = getSessionId();
    
    $db->query(
        'DELETE FROM cart_items 
         WHERE id = ? AND (user_id = ? OR (session_id = ? AND user_id IS NULL))',
        [$itemId, $userId, $sessionId]
    );
    
    sendResponse([
        'success' => true,
        'message' => 'Товар удалён из корзины'
    ]);
}