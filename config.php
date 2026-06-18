<?php
// =============================================
// КОНФИГУРАЦИЯ БАЗЫ ДАННЫХ
// =============================================

// Настройки сессии
ini_set('session.cookie_httponly', 1);
ini_set('session.use_strict_mode', 1);
ini_set('session.cookie_secure', 1); // Включить если есть HTTPS
ini_set('session.cookie_samesite', 'Strict');

// Запуск сессии
session_start();

// Настройки базы данных
define('DB_PATH', __DIR__ . '/../database/flyhigh.db');
define('DB_DSN', 'sqlite:' . DB_PATH);

// Секретные ключи (ИЗМЕНИТЕ НА СВОИ!)
define('SECRET_KEY', 'your-secret-key-here-change-it-please-123456789');
define('CSRF_KEY', 'csrf_token');

// Настройки CORS
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, X-CSRF-Token, X-Requested-With');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Класс для работы с базой данных
class Database {
    private static $instance = null;
    private $pdo;
    
    private function __construct() {
        try {
            $this->pdo = new PDO(DB_DSN);
            $this->pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
            $this->pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
            $this->pdo->exec('PRAGMA foreign_keys = ON');
        } catch (PDOException $e) {
            $this->sendError('Database connection failed', 500);
        }
    }
    
    public static function getInstance() {
        if (self::$instance === null) {
            self::$instance = new Database();
        }
        return self::$instance;
    }
    
    public function getConnection() {
        return $this->pdo;
    }
    
    public function query($sql, $params = []) {
        $stmt = $this->pdo->prepare($sql);
        $stmt->execute($params);
        return $stmt;
    }
    
    public function lastInsertId() {
        return $this->pdo->lastInsertId();
    }
    
    public function beginTransaction() {
        return $this->pdo->beginTransaction();
    }
    
    public function commit() {
        return $this->pdo->commit();
    }
    
    public function rollback() {
        return $this->pdo->rollBack();
    }
}

// Вспомогательные функции
function generateCSRFToken() {
    if (empty($_SESSION[CSRF_KEY])) {
        $_SESSION[CSRF_KEY] = bin2hex(random_bytes(32));
    }
    return $_SESSION[CSRF_KEY];
}

function verifyCSRFToken($token) {
    return isset($_SESSION[CSRF_KEY]) && hash_equals($_SESSION[CSRF_KEY], $token);
}

function hashPassword($password) {
    return password_hash($password, PASSWORD_BCRYPT, ['cost' => 12]);
}

function verifyPassword($password, $hash) {
    return password_verify($password, $hash);
}

function generateSessionToken() {
    return bin2hex(random_bytes(32));
}

function validateEmail($email) {
    return filter_var($email, FILTER_VALIDATE_EMAIL);
}

function sanitizeInput($data) {
    return htmlspecialchars(strip_tags(trim($data)), ENT_QUOTES, 'UTF-8');
}

function sendResponse($data, $status = 200) {
    http_response_code($status);
    echo json_encode($data);
    exit();
}

function sendError($message, $status = 400, $details = null) {
    $response = ['success' => false, 'error' => $message];
    if ($details) {
        $response['details'] = $details;
    }
    http_response_code($status);
    echo json_encode($response);
    exit();
}

function isAuthenticated() {
    return isset($_SESSION['user_id']) && isset($_SESSION['authenticated']) && $_SESSION['authenticated'] === true;
}

function getCurrentUser() {
    if (!isAuthenticated()) {
        return null;
    }
    
    $db = Database::getInstance();
    $stmt = $db->query('SELECT id, email, name, phone, role FROM users WHERE id = ? AND is_active = 1', [$_SESSION['user_id']]);
    return $stmt->fetch();
}

function isAdmin() {
    $user = getCurrentUser();
    return $user && $user['role'] === 'admin';
}

// Логирование действий
function logAction($user_id, $action, $details = null) {
    $db = Database::getInstance();
    $db->query(
        'INSERT INTO user_logs (user_id, action, details, ip_address) VALUES (?, ?, ?, ?)',
        [$user_id, $action, $details, $_SERVER['REMOTE_ADDR']]
    );
}

// Проверка лимита попыток входа
function checkLoginAttempts($email, $ip) {
    $db = Database::getInstance();
    $stmt = $db->query(
        'SELECT COUNT(*) as attempts FROM login_attempts 
         WHERE (email = ? OR ip_address = ?) 
         AND attempted_at > datetime("now", "-15 minutes")',
        [$email, $ip]
    );
    $result = $stmt->fetch();
    return $result['attempts'] < 5;
}

function recordLoginAttempt($email, $ip) {
    $db = Database::getInstance();
    $db->query(
        'INSERT INTO login_attempts (email, ip_address) VALUES (?, ?)',
        [$email, $ip]
    );
}

// Очистка старых сессий
function cleanupExpiredSessions() {
    $db = Database::getInstance();
    $db->query('DELETE FROM user_sessions WHERE expires_at < datetime("now")');
}

// Генерация номера заказа
function generateOrderNumber() {
    return 'FLY' . date('Ymd') . rand(1000, 9999);
}