<?php
// =============================================
// API ФОРМЫ СВЯЗИ
// =============================================

require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method !== 'POST') {
    sendError('Method not allowed', 405);
}

$data = json_decode(file_get_contents('php://input'), true) ?: $_POST;

$name = sanitizeInput($data['name'] ?? '');
$email = sanitizeInput($data['email'] ?? '');
$phone = sanitizeInput($data['phone'] ?? '');
$message = sanitizeInput($data['message'] ?? '');

if (empty($name) || strlen($name) < 2) {
    sendError('Введите корректное имя');
}

if (!validateEmail($email)) {
    sendError('Введите корректный email');
}

if (empty($message) || strlen($message) < 10) {
    sendError('Сообщение должно содержать минимум 10 символов');
}

$db = Database::getInstance();

try {
    $db->query(
        'INSERT INTO contacts (name, email, phone, message, created_at) VALUES (?, ?, ?, ?, datetime("now"))',
        [$name, $email, $phone, $message]
    );
    
    sendResponse([
        'success' => true,
        'message' => 'Сообщение отправлено. Мы свяжемся с вами в ближайшее время.'
    ]);
} catch (PDOException $e) {
    sendError('Ошибка при отправке сообщения', 500);
}