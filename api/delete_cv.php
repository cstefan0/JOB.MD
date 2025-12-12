<?php
require_once __DIR__ . '/db.php';

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: Content-Type');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

function sendErr($msg, $code = 400){
    header('Content-Type: application/json');
    http_response_code($code);
    echo json_encode(['error' => $msg]);
    exit;
}

$data = json_decode(file_get_contents('php://input'), true);
if (!$data || !isset($data['id'])) sendErr('No id provided', 400);
$id = intval($data['id']);
if ($id <= 0) sendErr('Invalid id', 400);

try{
    $pdo = getDb();
    $stmt = $pdo->prepare('DELETE FROM cvs WHERE id = ?');
    $stmt->execute([$id]);
    header('Content-Type: application/json');
    echo json_encode(['success' => true, 'message' => 'CV șters cu succes']);
    exit;
}catch(Exception $e){
    sendErr('Server error: ' . $e->getMessage(), 500);
}

?>
