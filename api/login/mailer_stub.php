<?php
// api/login/mailer_stub.php
declare(strict_types=1);

require_once __DIR__ . '/../config.php';

$apiRoot = dirname(__DIR__);
require_once $apiRoot . '/vendor/PHPMailer/src/PHPMailer.php';
require_once $apiRoot . '/vendor/PHPMailer/src/SMTP.php';
require_once $apiRoot . '/vendor/PHPMailer/src/Exception.php';

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception;

function send_otp_mail(string $toEmail, string $otp): bool
{
    if (defined('MAIL_DEV_ECHO') && MAIL_DEV_ECHO) {
        error_log("[DEV][OTP] Enviar a {$toEmail}: {$otp}");
    }

    if (!defined('SMTP_ENABLED') || !SMTP_ENABLED) {
        return true;
    }

    $mail = new PHPMailer(true);
    try {
        $mail->CharSet = 'UTF-8';
        $mail->isSMTP();
        $mail->Host = SMTP_HOST;
        $mail->SMTPAuth = true;
        $mail->Username = SMTP_USER;
        $mail->Password = SMTP_PASS;

        if (strtolower(SMTP_SECURE) === 'ssl') {
            $mail->SMTPSecure = PHPMailer::ENCRYPTION_SMTPS;
            $mail->Port = 465;
        } else {
            $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
            $mail->Port = SMTP_PORT; // 587
        }

        $mail->setFrom(SMTP_FROM, SMTP_FROM_NAME);
        $mail->addAddress($toEmail);

        $mail->isHTML(true);
        $mail->Subject = 'Tu código de acceso — Revolution Tattoo';
        $mail->Body = <<<HTML
<!doctype html><html lang="es"><body style="font-family:Arial,Helvetica,sans-serif;background:#f7f7f7;padding:24px;">
<div style="max-width:520px;margin:auto;background:#ffffff;border-radius:10px;border:1px solid #eee;padding:24px;">
  <h2 style="margin:0 0 12px;color:#111;">Acceso con código</h2>
  <p style="margin:0 0 16px;color:#333;">Tu código de acceso:</p>
  <p style="font-size:28px;letter-spacing:4px;font-weight:700;margin:0 0 18px;color:#a01515;">{$otp}</p>
  <p style="margin:0 0 10px;color:#444;">Este código caduca en <strong>5 minutos</strong>.</p>
  <p style="margin:0;color:#666;font-size:12px;">Si no solicitaste este código, ignora este correo.</p>
  <hr style="margin:18px 0;border:none;border-top:1px solid #eee;">
  <p style="margin:0;color:#999;font-size:12px;">© Revolution Tattoo</p>
</div></body></html>
HTML;
        $mail->AltBody = "Tu código de acceso es: {$otp}\nCaduca en 5 minutos.\n© Revolution Tattoo";

        // ---- DEBUG SMTP (temporal) ----
        $mail->SMTPDebug = 2; // 0=off, 2=verbose
        $mail->Debugoutput = function ($str, $level) {
            error_log("[SMTP][D$level] $str"); };

        $ok = $mail->send();
        if (!$ok) {
            error_log('[SMTP][ERROR] send() devolvió false');
        }
        return $ok;

    } catch (Exception $e) {
        error_log('[SMTP][ERROR] ' . $e->getMessage());
        return false;
    }
}
