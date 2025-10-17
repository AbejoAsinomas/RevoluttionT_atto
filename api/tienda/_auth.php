<?php
declare(strict_types=1);

require_once __DIR__ . '/../conexion.php';
require_once __DIR__ . '/../login/utils.php'; // usamos start_session() y try_autologin_from_cookie()

header('Content-Type: application/json; charset=utf-8');

/**
 * Inicia sesión exactamente como el módulo de login lo hace.
 * - Usa start_session() de utils.php (mismo SESSION_NAME, flags, etc.)
 * - Si no hay uid, intenta autologin por cookie remember (igual que auth_me.php)
 * - Si sigue sin uid => 401
 */
function rt_bootstrap_session_or_401(): int
{
    start_session(); // de /api/login/utils.php

    if (empty($_SESSION['uid'])) {
        // intenta autologin con cookie remember (misma función que usa auth_me.php)
        if (!try_autologin_from_cookie()) {
            http_response_code(401);
            echo json_encode(['ok' => false, 'error' => 'No autenticado'], JSON_UNESCAPED_UNICODE);
            exit;
        }
    }

    $uid = (int) ($_SESSION['uid'] ?? 0);
    if ($uid <= 0) {
        http_response_code(401);
        echo json_encode(['ok' => false, 'error' => 'No autenticado'], JSON_UNESCAPED_UNICODE);
        exit;
    }
    return $uid;
}

/**
 * Carga el usuario y su rol de la misma forma que auth_me.php
 * (mismo SQL, mismas tablas y nombres de columnas).
 * Devuelve array normalizado: ['id','name','email','role']
 */
function rt_load_user_or_401(int $uid): array
{
    $pdo = pdo();

    // Mismo SQL que en /api/login/auth_me.php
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
        // sesión huérfana: limpiar y exigir login (comportamiento espejo)
        $_SESSION = [];
        session_destroy();
        http_response_code(401);
        echo json_encode(['ok' => false, 'error' => 'No autenticado'], JSON_UNESCAPED_UNICODE);
        exit;
    }

    return [
        'id' => (int) $user['id_usuario'],
        'name' => (string) $user['nombre'],
        'email' => (string) $user['correo'],
        'role' => (string) $user['nombre_rol'], // ¡OJO!: exactamente como devuelve auth_me.php
    ];
}

/**
 * Exige uno de los roles permitidos. Si no pasa, 403.
 * Usa literalmente los textos de rol que tienes en la BD:
 *  - Cliente Básico
 *  - Cliente Pro
 *  - Artista
 *  - Superadmin
 */
function rt_require_role(array $allowedRoles): array
{
    $uid = rt_bootstrap_session_or_401();
    $user = rt_load_user_or_401($uid);

    if (!in_array($user['role'], $allowedRoles, true)) {
        http_response_code(403);
        echo json_encode(['ok' => false, 'error' => 'No autorizado', 'role' => $user['role']], JSON_UNESCAPED_UNICODE);
        exit;
    }
    return $user;
}

/** Atajo para PDO con tipado */
function rt_pdo(): PDO
{
    return pdo();
}
