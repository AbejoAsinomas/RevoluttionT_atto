<?php
declare(strict_types=1);

require_once __DIR__ . '/_auth.php';

// permite operar tienda a estos roles (según tu definición)
$ALLOWED_ROLES = ['Cliente Básico', 'Cliente Pro', 'Artista', 'Superadmin'];

// Devuelve el usuario logueado (id, name, email, role) o corta con 401/403
$user = rt_require_role($ALLOWED_ROLES);


try {
  $ALLOWED_ROLES = ['Superadmin', 'Artista'];
  rt_require_role($ALLOWED_ROLES);

  $id = isset($_GET['id']) ? (int) $_GET['id'] : 0;
  if ($id <= 0)
    throw new Exception('ID inválido');

  $pdo = pdo();
  $sql = "
      WITH img AS (
        SELECT
          pi.id_producto,
          MAX(CASE WHEN pi.orden = 1 THEN pi.url END) AS img1,
          MAX(CASE WHEN pi.orden = 2 THEN pi.url END) AS img2
        FROM producto_imagen pi
        GROUP BY pi.id_producto
      )
      SELECT
        p.id_producto                     AS id,
        p.nombre                          AS title,
        COALESCE(p.descripcion,'')        AS description,
        p.categoria                       AS category,
        CAST(p.precio AS DECIMAL(12,2))   AS price,
        p.stock                           AS stock,
        p.fecha_ingreso                   AS createdAt,
        COALESCE(i.img1,'')               AS imageFront,
        COALESCE(i.img2,'')               AS imageBack,
        COALESCE(p.etiqueta,'')           AS etiqueta
      FROM producto p
      LEFT JOIN img i ON i.id_producto = p.id_producto
      WHERE p.id_producto = ?
      LIMIT 1
    ";
  $stmt = pdo()->prepare($sql);
  $stmt->execute([$id]);
  $r = $stmt->fetch(PDO::FETCH_ASSOC);
  if (!$r)
    throw new Exception('Producto no encontrado');

  $tags = [];
  if (!empty($r['etiqueta'])) {
    $raw = preg_split('/[;,|]+/u', (string) $r['etiqueta']);
    foreach ($raw as $t) {
      $t = trim($t);
      if ($t !== '')
        $tags[] = mb_strtolower($t);
    }
    $tags = array_values(array_unique($tags));
  }

  $item = [
    'id' => (int) $r['id'],
    'title' => $r['title'],
    'description' => $r['description'],
    'category' => $r['category'],
    'price' => (float) $r['price'],
    'stock' => (int) $r['stock'],
    'createdAt' => $r['createdAt'],
    'imageFront' => $r['imageFront'],
    'imageBack' => $r['imageBack'],
    'etiqueta' => $r['etiqueta'],
    'tags' => $tags,
  ];

  echo json_encode(['ok' => true, 'item' => $item], JSON_UNESCAPED_UNICODE);
} catch (Throwable $e) {
  $code = ($e->getMessage() === 'ID inválido') ? 400 : 500;
  http_response_code($code);
  echo json_encode(['ok' => false, 'error' => $e->getMessage()], JSON_UNESCAPED_UNICODE);
}

$ALLOWED_ROLES = ['Cliente Básico', 'Cliente Pro', 'Artista', 'Superadmin'];
rt_require_role($ALLOWED_ROLES);
