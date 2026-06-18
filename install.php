<?php
// install.php - ЗАПУСТИТЬ ОДИН РАЗ ДЛЯ СОЗДАНИЯ БАЗЫ ДАННЫХ

// Настройки базы данных
define('DB_PATH', __DIR__ . '/database/flyhigh.db');

try {
    // Создаем папку database если её нет
    if (!is_dir(__DIR__ . '/database')) {
        mkdir(__DIR__ . '/database', 0777, true);
    }
    
    // Подключаемся к SQLite (файл создастся автоматически)
    $pdo = new PDO('sqlite:' . DB_PATH);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->exec('PRAGMA foreign_keys = ON');
    
    // Читаем SQL файл
    $sql = file_get_contents(__DIR__ . '/database/database.sql');
    
    if ($sql === false) {
        die('❌ Ошибка: файл database/database.sql не найден!');
    }
    
    // Разделяем SQL на отдельные запросы
    $queries = explode(';', $sql);
    $successCount = 0;
    $errorCount = 0;
    
    foreach ($queries as $query) {
        $query = trim($query);
        if (!empty($query)) {
            try {
                $pdo->exec($query);
                $successCount++;
            } catch (PDOException $e) {
                // Игнорируем ошибки "table already exists"
                if (strpos($e->getMessage(), 'already exists') === false) {
                    echo "⚠️ Ошибка: " . $e->getMessage() . "<br>\n";
                    $errorCount++;
                } else {
                    $successCount++;
                }
            }
        }
    }
    
    echo "<h1>✅ УСТАНОВКА ЗАВЕРШЕНА!</h1>";
    echo "<p>📊 Выполнено запросов: $successCount</p>";
    echo "<p>📁 База данных создана: " . DB_PATH . "</p>";
    echo "<p>🔐 Данные для входа администратора:</p>";
    echo "<ul>";
    echo "<li>Email: <strong>admin@flyhigh.ru</strong></li>";
    echo "<li>Пароль: <strong>Admin123!</strong></li>";
    echo "</ul>";
    echo "<p><a href='index.html'>Перейти на сайт →</a></p>";
    
} catch (PDOException $e) {
    die("❌ Ошибка подключения к базе данных: " . $e->getMessage());
}
?>