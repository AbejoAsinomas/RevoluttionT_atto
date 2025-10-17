<?php
// include_once('config.php');

// function conectar()
// {
//     try {
//         $conexion = new PDO(
//             "mysql:host=" . DB_HOST . ";dbname=" . DB_NAME,
//             DB_USER,
//             DB_PASS
//         );

//         $conexion->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
//         return $conexion;
//     } catch (\Throwable $th) {
//         echo "Error de conexion";
//         return null;
//     }
// }

declare(strict_types=1);
require_once __DIR__ . '/config.php';

function pdo(): PDO
{
    static $pdo = null;
    if ($pdo)
        return $pdo;

    $dsn = 'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=' . DB_CHARSET;
    $opt = [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ];
    $pdo = new PDO($dsn, DB_USER, DB_PASS, $opt);
    return $pdo;
}
