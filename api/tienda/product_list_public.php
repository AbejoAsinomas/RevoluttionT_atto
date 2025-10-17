<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

try {
  require_once __DIR__ . '/../conexion.php';
  $pdo = pdo();

  $all = isset($_GET['all']) && $_GET['all'] === '1';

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
      p.id_producto    AS id,
      p.nombre         AS title,
      COALESCE(p.descripcion, '') AS description,
      p.categoria      AS category,
      CAST(p.precio AS DECIMAL(12,2)) AS price,
      p.stock          AS stock,
      p.fecha_ingreso  AS createdAt,
      COALESCE(i.img1,'') AS imageFront,
      COALESCE(i.img2,'') AS imageBack,
      COALESCE(p.etiqueta,'') AS etiqueta,
      COALESCE(p.estado,'activo') AS estado
    FROM producto p
    LEFT JOIN img i ON i.id_producto = p.id_producto
    WHERE p.estado = 'activo'
    ORDER BY p.fecha_ingreso DESC, p.id_producto DESC
    " . ($all ? "" : " LIMIT 5");

  $rows = $pdo->query($sql)->fetchAll(PDO::FETCH_ASSOC);

  $items = array_map(function (array $r) {
    $tags = [];
    if (!empty($r['etiqueta'])) {
      $raw = preg_split('/[;,]+|,|\|/u', $r['etiqueta']);
      foreach ($raw as $t) {
        $t = trim($t);
        if ($t === '')
          continue;
        $norm = mb_strtolower(iconv('UTF-8', 'ASCII//TRANSLIT', $t));
        $norm = preg_replace('/\s+/', ' ', $norm);
        $tags[] = trim($norm);
      }
      $tags = array_values(array_unique($tags));
    }

    return [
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
      'estado' => $r['estado'],
      'tags' => $tags,
    ];
  }, $rows);

  echo json_encode(['ok' => true, 'items' => $items], JSON_UNESCAPED_UNICODE);
} catch (Throwable $e) {
  http_response_code(500);
  echo json_encode(['ok' => false, 'error' => 'Error listando productos públicos', 'detail' => $e->getMessage()], JSON_UNESCAPED_UNICODE);
}
