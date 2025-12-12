<?php
// DB helper - update credentials to match your XAMPP MySQL instance
function getDb(): PDO {
    $host = '127.0.0.1';
    $db   = 'jobjob';
    $user = 'root';
    $pass = ''; // default XAMPP MySQL password is empty for 'root'
    $charset = 'utf8mb4';
    $dsn = "mysql:host=$host;dbname=$db;charset=$charset";
    $opt = [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ];
    try {
        return new PDO($dsn, $user, $pass, $opt);
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'DB connection failed: ' . $e->getMessage()]);
        exit;
    }
}

function jsonResponse($payload, $status = 200) {
    header('Content-Type: application/json');
    http_response_code($status);
    echo json_encode($payload);
}

?>
