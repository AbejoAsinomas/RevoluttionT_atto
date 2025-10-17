<?php
declare(strict_types=1);

require_once __DIR__ . '/_auth.php';

// Solo roles con permiso
$ALLOWED_ROLES = ['Superadmin', 'Artista'];
$user = rt_require_role($ALLOWED_ROLES);
$userId = (int) ($user['id'] ?? 1);

header('Content-Type: application/json; charset=utf-8');

try {
    $pdo = pdo();
    $pdo->beginTransaction();

    // Campos del form (multipart/form-data)
    $id = isset($_POST['id']) ? (int) $_POST['id'] : 0;
    $title = trim($_POST['title'] ?? '');
    $description = trim($_POST['description'] ?? '');
    // ← acepta 'category' (del HTML) o 'categoria' (compat)
    $category = trim($_POST['category'] ?? ($_POST['categoria'] ?? ''));
    $etiqueta = trim($_POST['etiqueta'] ?? '');
    $price = (float) ($_POST['price'] ?? 0);
    $stock = isset($_POST['stock']) ? (int) $_POST['stock'] : 0;
    $createdAt = trim($_POST['createdAt'] ?? ($_POST['fecha_ingreso'] ?? date('Y-m-d')));

    if ($title === '') {
        throw new Exception('El nombre es requerido');
    }

    if ($id > 0) {
        $sql = "UPDATE producto
                   SET nombre=?, descripcion=?, categoria=?, precio=?, stock=?, fecha_ingreso=?, etiqueta=?
                 WHERE id_producto=?";
        $pdo->prepare($sql)->execute([$title, $description, $category, $price, $stock, $createdAt, $etiqueta, $id]);
    } else {
        $sql = "INSERT INTO producto (id_usuario, nombre, descripcion, categoria, precio, stock, fecha_ingreso, etiqueta, estado)
                VALUES (?,?,?,?,?,?,?,?, 'activo')";
        $pdo->prepare($sql)->execute([$userId, $title, $description, $category, $price, $stock, $createdAt, $etiqueta]);
        $id = (int) $pdo->lastInsertId();
    }

    // ==== Imágenes (opcional) ====
    $uploadDir = dirname(__DIR__, 2) . "/uploads/products/{$id}";
    if (!is_dir($uploadDir))
        @mkdir($uploadDir, 0775, true);

    $now = date('Ymd-His');
    $imgs = [
        ['field' => 'imagen1', 'orden' => 1, 'prefix' => 'front'],
        ['field' => 'imagen2', 'orden' => 2, 'prefix' => 'back'],
    ];

    foreach ($imgs as $img) {
        if (!isset($_FILES[$img['field']]) || $_FILES[$img['field']]['error'] !== UPLOAD_ERR_OK)
            continue;

        $tmp = $_FILES[$img['field']]['tmp_name'];
        $ext = pathinfo($_FILES[$img['field']]['name'], PATHINFO_EXTENSION) ?: 'png';
        $name = "{$img['prefix']}-{$now}-" . bin2hex(random_bytes(4)) . ".{$ext}";
        $dest = $uploadDir . '/' . $name;

        if (!move_uploaded_file($tmp, $dest)) {
            throw new Exception('Error subiendo imagen');
        }

        $urlRel = "uploads/products/{$id}/{$name}";
        $sqlImg = "INSERT INTO producto_imagen (id_producto, url, orden) VALUES (?,?,?)
                   ON DUPLICATE KEY UPDATE url=VALUES(url)";
        $pdo->prepare($sqlImg)->execute([$id, $urlRel, $img['orden']]);
    }

    $pdo->commit();
    echo json_encode(['ok' => true, 'id' => $id], JSON_UNESCAPED_UNICODE);
} catch (Throwable $e) {
    if (isset($pdo) && $pdo->inTransaction())
        $pdo->rollBack();
    $code = ($e->getMessage() === 'El nombre es requerido') ? 400 : 500;
    http_response_code($code);
    echo json_encode(['ok' => false, 'error' => $e->getMessage()], JSON_UNESCAPED_UNICODE);
}
