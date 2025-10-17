<?php
declare(strict_types=1);

require_once __DIR__ . '/_auth.php';

$ALLOWED_ROLES = ['Cliente Básico', 'Cliente Pro', 'Artista', 'Superadmin'];
$user = rt_require_role($ALLOWED_ROLES);

try {
    $ALLOWED_ROLES = ['Superadmin', 'Artista'];
    rt_require_role($ALLOWED_ROLES);

    $raw = file_get_contents('php://input') ?: '';
    $j = json_decode($raw, true);
    $ids = array_values(array_unique(array_map('intval', (array) ($j['ids'] ?? []))));
    if (!$ids)
        throw new Exception('Sin IDs');

    $pdo = pdo();
    $in = implode(',', array_fill(0, count($ids), '?'));
    $st = $pdo->prepare("UPDATE producto SET estado = 'oculto' WHERE id_producto IN ($in)");
    $st->execute($ids);

    echo json_encode(['ok' => true, 'hidden' => count($ids)], JSON_UNESCAPED_UNICODE);
} catch (Throwable $e) {
    http_response_code(($e->getMessage() === 'Sin IDs') ? 400 : 500);
    echo json_encode(['ok' => false, 'error' => $e->getMessage()], JSON_UNESCAPED_UNICODE);
}
