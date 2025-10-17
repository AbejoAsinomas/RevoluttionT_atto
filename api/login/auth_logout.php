<?php
declare(strict_types=1);

require_once __DIR__ . '/utils.php';
start_session();

// Revoca token remember (si hay) y borra la cookie
$okRevoke = remember_revoke_current();
if ($okRevoke) {
    error_log('[LOGOUT] Remember token revocado.');
}

// Destruye la sesión PHP y su cookie
$_SESSION = [];
if (ini_get('session.use_cookies')) {
    $p = session_get_cookie_params();
    setcookie(session_name(), '', time() - 42000, $p['path'], $p['domain'] ?? '', $p['secure'], $p['httponly']);
}
session_destroy();

json_ok(['message' => 'Sesión cerrada']);
