<?php
declare(strict_types=1);

require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../conexion.php';

function start_session(): void
{
    if (session_status() === PHP_SESSION_NONE) {
        session_set_cookie_params([
            'lifetime' => 0,
            'path' => '/',
            'domain' => '',
            'secure' => SESSION_SECURE,
            'httponly' => true,
            'samesite' => SESSION_SAMESITE,
        ]);
        session_name(SESSION_NAME);
        session_start();
    }
}

function json_ok(array $data = []): void
{
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => true] + $data);
    exit;
}

function json_error(string $msg = 'Error', int $code = 400, array $extra = []): void
{
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => $msg] + $extra);
    exit;
}

function sanitize_email(string $email): string
{
    return filter_var(trim($email), FILTER_SANITIZE_EMAIL) ?: '';
}
function sanitize_code(string $code): string
{
    return preg_replace('/\D+/', '', $code);
}
function now(): string
{
    return date('Y-m-d H:i:s');
}
function generate_otp(): string
{
    return str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
}
function generate_token(int $bytes = 32): string
{
    return bin2hex(random_bytes($bytes));
}
function hash_str(string $val): string
{
    return password_hash($val, PASSWORD_DEFAULT);
}
function verify_hash(string $val, string $hash): bool
{
    return password_verify($val, $hash);
}

/* ===== Remember-me ===== */
function set_remember_cookie(string $token): void
{
    $expire = time() + (REMEMBER_DAYS * 24 * 60 * 60);
    setcookie(REMEMBER_COOKIE_NAME, $token, [
        'expires' => $expire,
        'path' => '/',
        'domain' => '',
        'secure' => SESSION_SECURE,
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
}
function clear_remember_cookie(): void
{
    setcookie(REMEMBER_COOKIE_NAME, '', [
        'expires' => time() - 3600,
        'path' => '/',
        'domain' => '',
        'secure' => SESSION_SECURE,
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
}

function remember_store(int $uid, string $token): void
{
    $pdo = pdo();
    $hash = hash_str($token);
    $exp = (new DateTimeImmutable())->modify('+' . REMEMBER_DAYS . ' days')->format('Y-m-d H:i:s');
    $ua = $_SERVER['HTTP_USER_AGENT'] ?? '';
    $ip = $_SERVER['REMOTE_ADDR'] ?? '';
    $ua_h = substr(hash('sha256', $ua), 0, 64);
    $ip_h = substr(hash('sha256', $ip), 0, 64);

    $stmt = $pdo->prepare("INSERT INTO RememberLogin
        (id_usuario, token_hash, creado_en, ultimo_uso_en, expira_en, user_agent_hash, ip_hash, revocado, dispositivo)
        VALUES (?, ?, NOW(), NOW(), ?, ?, ?, 0, NULL)");
    $stmt->execute([$uid, $hash, $exp, $ua_h, $ip_h]);

    set_remember_cookie($token);
}

/**
 * Revoca el token remember actual (si coincide) y borra SIEMPRE la cookie del navegador.
 * Devuelve true si se revocó alguno en BD.
 */
function remember_revoke_current(): bool
{
    if (empty($_COOKIE[REMEMBER_COOKIE_NAME])) {
        return false;
    }
    $token = (string) $_COOKIE[REMEMBER_COOKIE_NAME];
    $pdo = pdo();

    $stmt = $pdo->prepare("SELECT id_remember, id_usuario, token_hash
                           FROM RememberLogin
                           WHERE revocado = 0
                             AND expira_en > NOW()");
    $stmt->execute();

    $revoked = false;
    foreach ($stmt as $row) {
        if (verify_hash($token, $row['token_hash'])) {
            $upd = $pdo->prepare("UPDATE RememberLogin
                                  SET revocado = 1, ultimo_uso_en = NOW()
                                  WHERE id_remember = ?");
            $upd->execute([$row['id_remember']]);
            $revoked = true;
            break;
        }
    }

    /**
     * Revoca TODOS los tokens remember de un usuario y borra la cookie local.
     * Devuelve la cantidad de tokens revocados.
     */
    function remember_revoke_all_for_user(int $uid): int
    {
        $pdo = pdo();
        $st = $pdo->prepare("UPDATE RememberLogin
                         SET revocado = 1, ultimo_uso_en = NOW()
                         WHERE id_usuario = ? AND revocado = 0");
        $st->execute([$uid]);
        $revoked = $st->rowCount();

        // Borra la cookie del navegador actual (si existía)
        clear_remember_cookie();

        return $revoked;
    }


    // borra SIEMPRE la cookie del navegador (coincida o no)
    clear_remember_cookie();

    if (!$revoked) {
        error_log('[LOGOUT] No se encontró token remember coincidente para revocar.');
    }
    return $revoked;
}

function remember_rotate_and_login(array $row): void
{
    start_session();
    $_SESSION['uid'] = (int) $row['id_usuario'];
    remember_revoke_current();
    $new = generate_token();
    remember_store((int) $row['id_usuario'], $new);
}

function try_autologin_from_cookie(): bool
{
    if (!empty($_SESSION['uid']))
        return true;
    if (empty($_COOKIE[REMEMBER_COOKIE_NAME]))
        return false;

    $token = (string) $_COOKIE[REMEMBER_COOKIE_NAME];
    $pdo = pdo();
    $stmt = $pdo->prepare("SELECT id_remember, id_usuario, token_hash
                            FROM RememberLogin
                            WHERE revocado=0 AND expira_en > NOW()");
    $stmt->execute();
    foreach ($stmt as $row) {
        if (verify_hash($token, $row['token_hash'])) {
            remember_rotate_and_login($row);
            return true;
        }
    }
    clear_remember_cookie();
    return false;
}

// ===== Helpers de Autenticación y Rol =====
function current_user(): ?array
{
    start_session();
    if (empty($_SESSION['uid'])) {
        if (!try_autologin_from_cookie())
            return null;
    }
    $uid = (int) ($_SESSION['uid'] ?? 0);
    if ($uid <= 0)
        return null;

    $pdo = pdo();
    $st = $pdo->prepare("
        SELECT u.id_usuario, u.nombre, u.correo, r.nombre_rol
        FROM Usuario u
        JOIN Rol r ON r.id_rol = u.id_rol
        WHERE u.id_usuario = ?
        LIMIT 1
    ");
    $st->execute([$uid]);
    $u = $st->fetch();
    return $u ?: null;
}

/**
 * Exige autenticación; si $roles está definido, valida que el usuario tenga uno de esos roles.
 * Devuelve el array del usuario (id_usuario, nombre, correo, nombre_rol).
 */
function require_auth(array $roles = null): array
{
    $u = current_user();
    if (!$u)
        json_error('No autenticado', 401);
    if ($roles && !in_array($u['nombre_rol'], $roles, true)) {
        json_error('No autorizado', 403);
    }
    return $u;
}


/* ===== Usuarios / Login ===== */
function find_user_by_email(string $correo): ?array
{
    $pdo = pdo();
    $st = $pdo->prepare("SELECT u.*, r.nombre_rol
                         FROM Usuario u
                         JOIN Rol r ON r.id_rol = u.id_rol
                         WHERE u.correo = ?");
    $st->execute([$correo]);
    $row = $st->fetch();
    return $row ?: null;
}

function create_otp_record(int $uid, string $otp_hash, string $exp): void
{
    $pdo = pdo();
    $st = $pdo->prepare("INSERT INTO Login
        (id_usuario, fecha_inicio_sesion, codigo_verificacion, otp_hash, otp_expira_en, estado, intentos, bloqueado_hasta)
        VALUES (?, NOW(), NULL, ?, ?, 'fallido', 0, NULL)");
    $st->execute([$uid, $otp_hash, $exp]);
}
function get_last_otp_row(int $uid): ?array
{
    $pdo = pdo();
    $st = $pdo->prepare("SELECT * FROM Login
                         WHERE id_usuario=? AND otp_hash IS NOT NULL
                         ORDER BY id_login DESC LIMIT 1");
    $st->execute([$uid]);
    $row = $st->fetch();
    return $row ?: null;
}
function update_login_attempts(array $otpRow, bool $success): void
{
    $pdo = pdo();
    if ($success) {
        $st = $pdo->prepare("UPDATE Login SET estado='exitoso' WHERE id_login=?");
        $st->execute([(int) $otpRow['id_login']]);
        return;
    }
    // fallo
    $intentos = ((int) $otpRow['intentos']) + 1;
    $bloqueoHasta = null;
    if ($intentos >= OTP_MAX_ATTEMPTS) {
        $bloqueoHasta = (new DateTimeImmutable())->modify('+' . OTP_BLOCK_MINUTES . ' minutes')->format('Y-m-d H:i:s');
    }
    $st = $pdo->prepare("UPDATE Login SET intentos=?, bloqueado_hasta=? WHERE id_login=?");
    $st->execute([$intentos, $bloqueoHasta, (int) $otpRow['id_login']]);
}
function is_rate_limited(int $uid): bool
{
    $pdo = pdo();
    $st = $pdo->prepare("SELECT COUNT(*) c FROM Login
                         WHERE id_usuario=? AND otp_hash IS NOT NULL
                           AND fecha_inicio_sesion >= (NOW() - INTERVAL 1 HOUR)");
    $st->execute([$uid]);
    $c = (int) $st->fetchColumn();
    return $c >= OTP_MAX_PER_HOUR;
}
function is_in_cooldown(?array $otpRow): bool
{
    if (!$otpRow)
        return false;
    $last = strtotime((string) $otpRow['fecha_inicio_sesion']);
    return (time() - $last) < OTP_RESEND_COOLDOWN_SEC;
}

/* ===== Alias opcional para evitar errores si alguien llama db() ===== */
function db(): PDO
{
    return pdo();
}
