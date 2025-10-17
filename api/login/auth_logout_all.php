<?php
declare(strict_types=1);

require_once __DIR__ . '/utils.php';
start_session();

// Requiere usuario autenticado (sesión o cookie remember)
$uid = $_SESSION['uid'] ?? null;
if (!$uid) {
    // Intento de auto-login por cookie (si aplica)
    if (!try_autologin_from_cookie()) {
        json_error('No autenticado', 401);
    }
    $uid = $_SESSION['uid'] ?? null;
    if (!$uid)
        json_error('No autenticado', 401);
}

// Revoca todos los tokens remember del usuario
$revoked = remember_revoke_all_for_user((int) $uid);
error_log("[LOGOUT-ALL] Revocados {$revoked} tokens para uid={$uid}");

// Destruye sesión PHP actual
$_SESSION = [];
if (ini_get('session.use_cookies')) {
    $p = session_get_cookie_params();
    setcookie(session_name(), '', time() - 42000, $p['path'], $p['domain'] ?? '', $p['secure'], $p['httponly']);
}
session_destroy();

json_ok(['message' => 'Sesiones cerradas en todos los dispositivos', 'revoked' => $revoked]);
