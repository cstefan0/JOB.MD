<?php
require_once __DIR__ . '/db.php';
header('Content-Type: application/json');
try{
    $pdo = getDb();
    $stmt = $pdo->query("SHOW COLUMNS FROM cvs");
    $cols = $stmt->fetchAll(PDO::FETCH_ASSOC);
    echo json_encode(['ok' => true, 'columns' => $cols]);
}catch(Exception $e){
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => $e->getMessage()]);
}

?>
