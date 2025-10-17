<?php
declare(strict_types=1);
require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/mailer_stub.php';
header('Content-Type: text/plain; charset=utf-8');
$ok = send_otp_mail('scalexis71@gmail.com', '123456');
echo $ok ? 'OK' : 'ERROR (ver error_log)';
