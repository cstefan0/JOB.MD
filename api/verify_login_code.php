<?php
require_once __DIR__ . '/db.php';
header('Content-Type: application/json');

function jsonResponse($payload, $status = 200) {
    header('Content-Type: application/json');
    http_response_code($status);
    echo json_encode($payload);
}

function vlog($m){
    $line = '['.date('Y-m-d H:i:s').'] '.(is_string($m)?$m:json_encode($m))."\n";
    @file_put_contents(sys_get_temp_dir().DIRECTORY_SEPARATOR.'verify_login.log', $line, FILE_APPEND|LOCK_EX);
    @file_put_contents(__DIR__.DIRECTORY_SEPARATOR.'verify_login.log', $line, FILE_APPEND|LOCK_EX);
}

$raw = file_get_contents('php://input');
$data = json_decode($raw, true);
if(!$data){ jsonResponse(['error'=>'No input'],400); exit; }
$email = filter_var($data['email'] ?? '', FILTER_SANITIZE_EMAIL);
$code = trim($data['code'] ?? '');
if(!$email || !$code){ jsonResponse(['error'=>'Email and code required'],400); exit; }

$pdo = getDb();
try{
    $stmt = $pdo->prepare('SELECT id FROM users WHERE email = ?');
    $stmt->execute([$email]);
}catch(Exception $e){ vlog('User lookup error: '.$e->getMessage()); jsonResponse(['error'=>'DB error'],500); exit; }
$user = $stmt->fetch(PDO::FETCH_ASSOC);
if(!$user){ jsonResponse(['error'=>'Invalid email or code'],401); exit; }
$user_id = $user['id'];

try{
    $now = (new DateTime())->format('Y-m-d H:i:s');
    $q = $pdo->prepare('SELECT id, code, expires_at FROM login_codes WHERE user_id = ? AND code = ? ORDER BY created_at DESC LIMIT 1');
    $q->execute([$user_id, $code]);
    $row = $q->fetch(PDO::FETCH_ASSOC);
    if(!$row){ vlog('No matching code for user '.$user_id); jsonResponse(['error'=>'Invalid code'],401); exit; }
    if($row['expires_at'] < $now){ vlog('Code expired for user '.$user_id); jsonResponse(['error'=>'Code expired'],401); exit; }
    // create session
    session_start();
    $_SESSION['user_id'] = $user_id;
    // fetch profile
    $p = $pdo->prepare('SELECT id,email,first_name,last_name,phone FROM users WHERE id = ?');
    $p->execute([$user_id]);
    $profile = $p->fetch(PDO::FETCH_ASSOC);
    // delete used code(s)
    $d = $pdo->prepare('DELETE FROM login_codes WHERE user_id = ?');
    $d->execute([$user_id]);
    vlog('User '.$user_id.' logged in via code');
    jsonResponse(['success'=>true,'message'=>'Logged in','user'=>$profile]);
    exit;
}catch(Exception $e){ vlog('Verify code exception: '.$e->getMessage()); jsonResponse(['error'=>'Server error'],500); exit; }

?>