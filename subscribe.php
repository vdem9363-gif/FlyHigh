<?php
// =============================================
// API ПОДПИСКИ
// =============================================

require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method !== 'POST') {
    sendError('Method not allowed', 405);
}

$data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
$email = sanitizeInput($data['email'] ?? '');

if (!validateEmail($email)) {
    sendError('Введите корректный email');
}

$db = Database::getInstance();

try {
    $db->query(
        'INSERT INTO subscribers (email, created_at) VALUES (?, datetime("now"))',
        [$email]
    );
    
    sendResponse([
        'success' => true,
        'message' => 'Вы успешно подписались на рассылку'
    ]);
} catch (PDOException $e) {
    if (strpos($e->getMessage(), 'UNIQUE') !== false) {
        sendError('Вы уже подписаны на рассылку', 409);
    }
    sendError('Ошибка при подписке', 500);
}