<?php
// DEBUG endpoint: returns last login code for given email. REMOVE in production.
require_once __DIR__ . '/db.php';
header('Content-Type: application/json');
if ($_SERVER['REQUEST_METHOD'] !== 'POST') { http_response_code(405); echo json_encode(['error'=>'Use POST']); exit; }
$raw = file_get_contents('php://input');
$data = json_decode($raw, true);
if(!$data || empty($data['email'])){ echo json_encode(['error'=>'email required']); exit; }
$email = filter_var($data['email'], FILTER_SANITIZE_EMAIL);
$pdo = getDb();
try{
    $stmt = $pdo->prepare('SELECT u.id as user_id, lc.code, lc.expires_at, lc.created_at FROM users u JOIN login_codes lc ON u.id = lc.user_id WHERE u.email = ? ORDER BY lc.created_at DESC LIMIT 1');
    $stmt->execute([$email]);
    $row = $stmt->fetch(PDO::FETCH_ASSOC);
    if(!$row) { echo json_encode(['error'=>'No code found']); exit; }
    echo json_encode(['success'=>true,'email'=>$email,'code'=>$row['code'],'expires_at'=>$row['expires_at']]);
}catch(Exception $e){ echo json_encode(['error'=>'db error','message'=>$e->getMessage()]); }
?>