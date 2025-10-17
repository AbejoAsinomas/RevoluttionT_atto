<?php

declare(strict_types=1);
require_once __DIR__ . '/utils.php';
require_once __DIR__ . '/mailer_stub.php';

start_session();

$correo = sanitize_email($_POST['correo'] ?? '');
$rememberMe = filter_var($_POST['rememberMe'] ?? 'false', FILTER_VALIDATE_BOOL);

if (!$correo) {
    // Respuesta neutral
    json_ok(['message' => 'Si el correo es válido, te enviamos un código.']);
}

$user = find_user_by_email($correo);

// Respuesta neutral siempre (no revelar si existe)
if (!$user) {
    usleep(200_000);
    json_ok(['message' => 'Si el correo es válido, te enviamos un código.']);
}

// Rate limit por hora
// ... arriba ya sanitizaste $correo y buscaste $user

// Rate limit por hora
if (is_rate_limited((int) $user['id_usuario'])) {
    error_log("[OTP][RATE-LIMIT] {$correo} alcanzó el límite por hora");
    json_ok(['message' => 'Si el correo es válido, te enviamos un código.']);
}

// Cooldown 60s
$last = get_last_otp_row((int) $user['id_usuario']);
if (is_in_cooldown($last)) {
    error_log("[OTP][COOLDOWN] {$correo} aún en cooldown (menos de " . OTP_RESEND_COOLDOWN_SEC . "s)");
    json_ok(['message' => 'Si el correo es válido, te enviamos un código.']);
}

// Generar OTP, guardar y enviar
$otp = generate_otp();
$otp_hash = password_hash($otp, PASSWORD_DEFAULT);
$exp = (new DateTimeImmutable())->modify('+' . OTP_TTL_MINUTES . ' minutes')->format('Y-m-d H:i:s');
create_otp_record((int) $user['id_usuario'], $otp_hash, $exp);

// Enviar
$sent = send_otp_mail($correo, $otp);
if (!$sent) {
    error_log("[OTP][SMTP_FAIL] Falló el envío a {$correo}");
}

// Respuesta neutral siempre
json_ok(['message' => 'Si el correo es válido, te enviamos un código.']);
