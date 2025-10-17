<?php

declare(strict_types=1);
require_once __DIR__ . '/utils.php';
require_once __DIR__ . '/mailer_stub.php';

start_session();

$correo = sanitize_email($_POST['correo'] ?? '');
if (!$correo) {
    // neutral
    json_ok(['message' => 'Si el correo es válido, te reenviamos un código.']);
}

$user = find_user_by_email($correo);
if (!$user) {
    usleep(200_000);
    json_ok(['message' => 'Si el correo es válido, te reenviamos un código.']);
}

// Rate limit y cooldown
if (is_rate_limited((int) $user['id_usuario'])) {
    json_ok(['message' => 'Si el correo es válido, te reenviamos un código.']);
}
$last = get_last_otp_row((int) $user['id_usuario']);
if (is_in_cooldown($last)) {
    json_ok(['message' => 'Si el correo es válido, te reenviamos un código.']);
}

// Generar nuevo OTP (el último es el válido)
$otp = generate_otp();
$otp_hash = password_hash($otp, PASSWORD_DEFAULT);
$exp = (new DateTimeImmutable())->modify('+' . OTP_TTL_MINUTES . ' minutes')->format('Y-m-d H:i:s');
create_otp_record((int) $user['id_usuario'], $otp_hash, $exp);

// Enviar
send_otp_mail($correo, $otp);

// neutral
json_ok(['message' => 'Si el correo es válido, te reenviamos un código.']);
