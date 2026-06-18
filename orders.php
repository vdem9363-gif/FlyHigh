<?php
// =============================================
// API ЗАКАЗОВ
// =============================================

require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        handleGetOrders();
        break;
    case 'POST':
        handleCreateOrder();
        break;
    default:
        sendError('Method not allowed', 405);
}

function handleGetOrders() {
    if (!isAuthenticated()) {
        sendError('Необходима авторизация', 401);
    }
    
    $db = Database::getInstance();
    
    $stmt = $db->query(
        'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC',
        [$_SESSION['user_id']]
    );
    $orders = $stmt->fetchAll();
    
    foreach ($orders as &$order) {
        $stmt = $db->query('SELECT * FROM order_items WHERE order_id = ?', [$order['id']]);
        $order['items'] = $stmt->fetchAll();
    }
    
    sendResponse([
        'success' => true,
        'orders' => $orders
    ]);
}

function handleCreateOrder() {
    $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
    
    $customerName = sanitizeInput($data['customer_name'] ?? '');
    $customerEmail = sanitizeInput($data['customer_email'] ?? '');
    $customerPhone = sanitizeInput($data['customer_phone'] ?? '');
    $deliveryAddress = sanitizeInput($data['delivery_address'] ?? '');
    $deliveryCity = sanitizeInput($data['delivery_city'] ?? '');
    $paymentMethod = sanitizeInput($data['payment_method'] ?? 'card');
    $comment = sanitizeInput($data['comment'] ?? '');
    
    // Валидация
    if (empty($customerName) || empty($customerEmail) || empty($customerPhone) || empty($deliveryAddress)) {
        sendError('Заполните все обязательные поля');
    }
    
    if (!validateEmail($customerEmail)) {
        sendError('Введите корректный email');
    }
    
    $db = Database::getInstance();
    
    // Получение корзины
    $userId = isAuthenticated() ? $_SESSION['user_id'] : null;
    $sessionId = getSessionId();
    
    $stmt = $db->query(
        'SELECT ci.*, p.title, p.price 
         FROM cart_items ci 
         JOIN products p ON ci.product_id = p.id 
         WHERE (ci.user_id = ? OR (ci.session_id = ? AND ci.user_id IS NULL))',
        [$userId, $sessionId]
    );
    $cartItems = $stmt->fetchAll();
    
    if (empty($cartItems)) {
        sendError('Корзина пуста');
    }
    
    // Проверка наличия товаров
    foreach ($cartItems as $item) {
        $stmt = $db->query('SELECT stock FROM products WHERE id = ?', [$item['product_id']]);
        $product = $stmt->fetch();
        if (!$product || $product['stock'] < $item['quantity']) {
            sendError("Недостаточно товара: {$item['title']}");
        }
    }
    
    // Расчет суммы
    $subtotal = 0;
    foreach ($cartItems as $item) {
        $subtotal += $item['quantity'] * $item['price'];
    }
    
    $deliveryPrice = 0;
    $total = $subtotal + $deliveryPrice;
    
    $orderNumber = generateOrderNumber();
    
    try {
        $db->beginTransaction();
        
        // Создание заказа
        $db->query(
            'INSERT INTO orders (order_number, user_id, session_id, status, payment_method, payment_status, 
             delivery_address, delivery_city, customer_name, customer_email, customer_phone, 
             customer_comment, subtotal, delivery_price, total, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime("now"))',
            [$orderNumber, $userId, $sessionId, 'pending', $paymentMethod, 'pending',
             $deliveryAddress, $deliveryCity, $customerName, $customerEmail, $customerPhone,
             $comment, $subtotal, $deliveryPrice, $total]
        );
        
        $orderId = $db->lastInsertId();
        
        // Добавление товаров в заказ и обновление остатков
        foreach ($cartItems as $item) {
            $db->query(
                'INSERT INTO order_items (order_id, product_id, product_name, product_price, size, color, quantity)
                 VALUES (?, ?, ?, ?, ?, ?, ?)',
                [$orderId, $item['product_id'], $item['title'], $item['price'], 
                 $item['size'], $item['color'], $item['quantity']]
            );
            
            $db->query(
                'UPDATE products SET stock = stock - ? WHERE id = ?',
                [$item['quantity'], $item['product_id']]
            );
        }
        
        // Очистка корзины
        $db->query(
            'DELETE FROM cart_items WHERE user_id = ? OR (session_id = ? AND user_id IS NULL)',
            [$userId, $sessionId]
        );
        
        $db->commit();
        
        // Отправка email уведомления (если настроена почта)
        // sendOrderEmail($customerEmail, $orderNumber, $total);
        
        sendResponse([
            'success' => true,
            'message' => 'Заказ успешно оформлен',
            'order' => [
                'number' => $orderNumber,
                'total' => $total,
                'status' => 'pending'
            ]
        ]);
        
    } catch (PDOException $e) {
        $db->rollback();
        sendError('Ошибка при оформлении заказа: ' . $e->getMessage(), 500);
    }
}