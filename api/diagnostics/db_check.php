<?php
// api/diagnostics/db_check.php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');

require_once __DIR__ . '/../conexion.php';

try {
    $pdo = pdo();
    $ver = $pdo->query('SELECT VERSION()')->fetchColumn();
    $db = $pdo->query('SELECT DATABASE()')->fetchColumn();
    echo json_encode(['ok' => true, 'db' => $db, 'mysql_version' => $ver], JSON_UNESCAPED_UNICODE);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => $e->getMessage()], JSON_UNESCAPED_UNICODE);
}
