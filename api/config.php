<?php

// define('DB_HOST', 'localhost');
// define('DB_USER', 'root');
// define('DB_PASS', '');
// define('DB_NAME', 'revolution_tatto');

declare(strict_types=1);

// AJUSTA ESTAS CONSTANTES A TU ENTORNO LOCAL
const DB_HOST = '127.0.0.1';
const DB_NAME = 'revolution_tatto';
const DB_USER = 'root';
const DB_PASS = '';
const DB_CHARSET = 'utf8mb4';

// Sesión
const SESSION_NAME = 'rt_session';
const SESSION_SECURE = false;   // true si sirves por HTTPS
const SESSION_SAMESITE = 'Lax';

// Remember-me
const REMEMBER_COOKIE_NAME = 'rt_remember_token';
const REMEMBER_DAYS = 30;

// OTP / Seguridad
const OTP_TTL_MINUTES = 5;
const OTP_MAX_ATTEMPTS = 5;         // intentos por OTP
const OTP_BLOCK_MINUTES = 15;       // bloqueo tras exceder intentos
const OTP_RESEND_COOLDOWN_SEC = 30; // cooldown para reenviar
const OTP_MAX_PER_HOUR = 10;         // rate limit por hora

// Mail
const MAIL_FROM = 'no-reply@revolution.local';
const MAIL_SENDER = 'Revolution Tattoo';
const MAIL_DEV_ECHO = true; // en dev, imprime OTP en error_log

// Redirección post-login (ajusta a tu home/panel)

// ===== SMTP (Gmail u otro) =====
const SMTP_ENABLED = true;                 // activar envío real por SMTP
const SMTP_HOST = 'smtp.gmail.com';
const SMTP_PORT = 587;                  // 587 = STARTTLS | 465 = SMTPS
const SMTP_SECURE = 'tls';                // 'tls' (587) ó 'ssl' (465)
const SMTP_USER = 'adsoriogrupo@gmail.com';   // ej: scalexis71@gmail.com correo remitente verificado para enviar a los demas correos
const SMTP_PASS = 'eepg bmvz jjuq jbqq';         // 16 caracteres (App Password) para autenticar en Gmail
const SMTP_FROM = SMTP_USER;            // Gmail exige que el FROM coincida con tu cuenta o alias autorizado
const SMTP_FROM_NAME = 'Revolution Tattoo';  // nombre remitente

const POST_LOGIN_REDIRECT = '../html/home.html';
