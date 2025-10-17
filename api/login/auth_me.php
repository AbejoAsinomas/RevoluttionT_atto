<?php
declare(strict_types=1);

require_once __DIR__ . '/utils.php';
require_once __DIR__ . '/../conexion.php';

start_session();

// Si no hay sesión, intenta autologin por cookie remember
if (empty($_SESSION['uid'])) {
    if (!try_autologin_from_cookie()) {
        json_error('No autenticado', 401);
    }
}

$uid = (int) ($_SESSION['uid'] ?? 0);
if ($uid <= 0) {
    json_error('No autenticado', 401);
}

$pdo = pdo();
$st = $pdo->prepare("
    SELECT u.id_usuario, u.nombre, u.correo, r.nombre_rol
    FROM Usuario u
    JOIN Rol r ON r.id_rol = u.id_rol
    WHERE u.id_usuario = ?
    LIMIT 1
");
$st->execute([$uid]);
$user = $st->fetch();

if (!$user) {
    // sesión huérfana: limpiar y exigir login
    $_SESSION = [];
    session_destroy();
    json_error('No autenticado', 401);
}

json_ok([
    'user' => [
        'id' => (int) $user['id_usuario'],
        'name' => $user['nombre'],
        'email' => $user['correo'],
        'role' => $user['nombre_rol'],
    ]
]);
