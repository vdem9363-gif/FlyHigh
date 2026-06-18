<?php
// =============================================
// API АВТОРИЗАЦИИ И РЕГИСТРАЦИИ
// =============================================

require_once 'config.php';

$action = $_GET['action'] ?? $_POST['action'] ?? '';

switch ($action) {
    case 'register':
        handleRegister();
        break;
    case 'login':
        handleLogin();
        break;
    case 'logout':
        handleLogout();
        break;
    case 'me':
        handleGetMe();
        break;
    case 'check':
        handleCheckAuth();
        break;
    default:
        sendError('Invalid action', 400);
}

function handleRegister() {
    $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
    
    $name = sanitizeInput($data['name'] ?? '');
    $email = sanitizeInput($data['email'] ?? '');
    $password = $data['password'] ?? '';
    $phone = sanitizeInput($data['phone'] ?? '');
    
    // Валидация
    if (empty($name) || strlen($name) < 2) {
        sendError('Имя должно содержать минимум 2 символа');
    }
    
    if (!validateEmail($email)) {
        sendError('Введите корректный email');
    }
    
    if (strlen($password) < 6) {
        sendError('Пароль должен содержать минимум 6 символов');
    }
    
    $db = Database::getInstance();
    
    // Проверка существования пользователя
    $stmt = $db->query('SELECT id FROM users WHERE email = ?', [$email]);
    if ($stmt->fetch()) {
        sendError('Пользователь с таким email уже существует', 409);
    }
    
    // Создание пользователя
    $passwordHash = hashPassword($password);
    
    try {
        $db->query(
            'INSERT INTO users (email, password_hash, name, phone, created_at) VALUES (?, ?, ?, ?, datetime("now"))',
            [$email, $passwordHash, $name, $phone]
        );
        
        $userId = $db->lastInsertId();
        
        // Создание сессии
        $_SESSION['user_id'] = $userId;
        $_SESSION['authenticated'] = true;
        $_SESSION['user_name'] = $name;
        $_SESSION['user_email'] = $email;
        $_SESSION['user_role'] = 'user';
        
        sendResponse([
            'success' => true,
            'message' => 'Регистрация успешна',
            'user' => [
                'id' => $userId,
                'name' => $name,
                'email' => $email,
                'role' => 'user'
            ]
        ]);
    } catch (PDOException $e) {
        sendError('Ошибка при регистрации', 500);
    }
}

function handleLogin() {
    $data = json_decode(file_get_contents('php://input'), true) ?: $_POST;
    
    $email = sanitizeInput($data['email'] ?? '');
    $password = $data['password'] ?? '';
    $remember = $data['remember'] ?? false;
    $ip = $_SERVER['REMOTE_ADDR'];
    
    if (!validateEmail($email) || empty($password)) {
        sendError('Введите email и пароль');
    }
    
    // Проверка попыток входа
    if (!checkLoginAttempts($email, $ip)) {
        sendError('Слишком много попыток входа. Попробуйте через 15 минут', 429);
    }
    
    $db = Database::getInstance();
    
    $stmt = $db->query(
        'SELECT id, email, name, password_hash, role, is_active FROM users WHERE email = ?',
        [$email]
    );
    $user = $stmt->fetch();
    
    if (!$user || !verifyPassword($password, $user['password_hash'])) {
        recordLoginAttempt($email, $ip);
        sendError('Неверный email или пароль', 401);
    }
    
    if ($user['is_active'] != 1) {
        sendError('Аккаунт заблокирован', 403);
    }
    
    // Успешный вход
    $_SESSION['user_id'] = $user['id'];
    $_SESSION['authenticated'] = true;
    $_SESSION['user_name'] = $user['name'];
    $_SESSION['user_email'] = $user['email'];
    $_SESSION['user_role'] = $user['role'];
    
    if ($remember) {
        ini_set('session.cookie_lifetime', 604800); // 7 дней
        session_regenerate_id(true);
    }
    
    // Обновление времени последнего входа
    $db->query('UPDATE users SET last_login = datetime("now") WHERE id = ?', [$user['id']]);
    
    // Очистка неудачных попыток
    $db->query('DELETE FROM login_attempts WHERE email = ? OR ip_address = ?', [$email, $ip]);
    
    sendResponse([
        'success' => true,
        'message' => 'Вход выполнен',
        'user' => [
            'id' => $user['id'],
            'name' => $user['name'],
            'email' => $user['email'],
            'role' => $user['role']
        ]
    ]);
}

function handleLogout() {
    session_destroy();
    sendResponse(['success' => true, 'message' => 'Выход выполнен']);
}

function handleGetMe() {
    if (!isAuthenticated()) {
        sendError('Не авторизован', 401);
    }
    
    $user = getCurrentUser();
    if (!$user) {
        sendError('Пользователь не найден', 404);
    }
    
    sendResponse([
        'success' => true,
        'user' => $user
    ]);
}

function handleCheckAuth() {
    sendResponse([
        'authenticated' => isAuthenticated(),
        'user' => getCurrentUser()
    ]);
}