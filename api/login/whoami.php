<?php
declare(strict_types=1);

require_once __DIR__ . '/../config.php';

header('Content-Type: application/json; charset=utf-8');

if (session_status() === PHP_SESSION_NONE) {
    session_name(SESSION_NAME);
    session_start();
}

echo json_encode([
    'ok' => true,
    'session' => [
        'name' => SESSION_NAME,
        'exists' => (session_status() === PHP_SESSION_ACTIVE),
        'keys' => array_keys($_SESSION ?? []),
    ],
    'user_raw' => [
        'user' => $_SESSION['user'] ?? null,
        'auth_user' => $_SESSION['auth_user'] ?? null,
        'auth.user' => $_SESSION['auth']['user'] ?? null,
        'login.user' => $_SESSION['login']['user'] ?? null,
        'rt_user' => $_SESSION['rt_user'] ?? null,
        'me' => $_SESSION['me'] ?? null,
    ]
], JSON_UNESCAPED_UNICODE);
