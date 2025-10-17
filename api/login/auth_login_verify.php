<?php

declare(strict_types=1);
require_once __DIR__ . '/utils.php';

start_session();

$correo = sanitize_email($_POST['correo'] ?? '');
$codigo = sanitize_code($_POST['codigo'] ?? '');
$rememberMe = filter_var($_POST['rememberMe'] ?? ($_SESSION['pref_remember'] ?? 'false'), FILTER_VALIDATE_BOOL);

if (!$correo || !preg_match('/^\d{6}$/', $codigo)) {
    json_error('Código inválido o expirado.', 401);
}

$user = find_user_by_email($correo);
if (!$user) {
    usleep(200_000);
    json_error('Código inválido o expirado.', 401);
}

$otpRow = get_last_otp_row((int) $user['id_usuario']);
if (!$otpRow) {
    json_error('Código inválido o expirado.', 401);
}

// Bloqueo activo
if (!empty($otpRow['bloqueado_hasta']) && strtotime($otpRow['bloqueado_hasta']) > time()) {
    json_error('Código inválido o expirado.', 401);
}

// Expirado
if (empty($otpRow['otp_expira_en']) || strtotime($otpRow['otp_expira_en']) < time()) {
    json_error('Código inválido o expirado.', 401);
}

// Verificar código
if (!password_verify($codigo, (string) $otpRow['otp_hash'])) {
    update_login_attempts($otpRow, false);
    json_error('Código inválido o expirado.', 401);
}

// Éxito: crear sesión y opcional remember-me
$_SESSION['uid'] = (int) $user['id_usuario'];

if ($rememberMe) {
    $token = generate_token();
    remember_store((int) $user['id_usuario'], $token);
}

// Marcar login exitoso
update_login_attempts($otpRow, true);

// Responder con datos mínimos de usuario/rol
json_ok([
    'user' => [
        'id_usuario' => (int) $user['id_usuario'],
        'nombre' => $user['nombre'],
        'correo' => $user['correo'],
        'rol' => $user['nombre_rol'],
    ],
    'redirect' => POST_LOGIN_REDIRECT
]);
