<?php
// api/ping.php - простой проверочный файл
header('Content-Type: application/json');
echo json_encode(['status' => 'ok', 'time' => time()]);