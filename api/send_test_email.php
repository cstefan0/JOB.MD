<?php
// send_test_email.php
// Usage (POST JSON): { "to": "you@example.com" }
// Reads SMTP settings from api/config.php and attempts to send a simple test email.
require_once __DIR__ . '/db.php';
header('Content-Type: application/json');

$cfg = @include __DIR__ . '/config.php';
if(!is_array($cfg)){
    echo json_encode(['error'=>'Missing or invalid api/config.php']); exit;
}
$raw = file_get_contents('php://input');
$data = json_decode($raw, true);
$to = $data['to'] ?? ($cfg['admin_email'] ?? null);
if(!$to){ echo json_encode(['error'=>'No recipient specified']); exit; }

$autoload = __DIR__ . '/../vendor/autoload.php';
if(file_exists($autoload)){
    require_once $autoload;
    try{
        $mail = new PHPMailer\PHPMailer\PHPMailer(true);
        $smtp = $cfg['smtp'] ?? [];
        if(empty($smtp['username']) || empty($smtp['password'])){
            echo json_encode(['error'=>'SMTP not configured in api/config.php']); exit;
        }
        $mail->isSMTP();
        $mail->Host = $smtp['host'] ?? 'smtp.gmail.com';
        $mail->SMTPAuth = true;
        $mail->Username = $smtp['username'];
        $mail->Password = $smtp['password'];
        $mail->SMTPSecure = $smtp['secure'] ?? 'tls';
        $mail->Port = $smtp['port'] ?? 587;
        $from = $cfg['admin_email'] ?? $smtp['username'];
        $mail->setFrom($from, 'JobJob Test');
        $mail->addAddress($to);
        $mail->Subject = 'JobJob Test Email';
        $mail->Body = "Acesta este un email de test trimis de JobJob. Daca il primesti, SMTP-ul functioneaza.";
        $mail->send();
        echo json_encode(['success'=>true,'message'=>'Email trimis cu PHPMailer']); exit;
    }catch(Exception $e){
        echo json_encode(['error'=>'PHPMailer exception','message'=>$e->getMessage()]); exit;
    }
} else {
    // no PHPMailer, fallback to mail()
    $subject = 'JobJob Test Email';
    $body = 'Acesta este un email de test trimis de JobJob (fallback mail()).';
    $headers = 'From: ' . ($cfg['admin_email'] ?? 'no-reply@jobjob.local') . "\r\n";
    $ok = @mail($to, $subject, $body, $headers);
    if($ok) echo json_encode(['success'=>true,'message'=>'Email trimis cu mail()']);
    else echo json_encode(['error'=>'mail() failed']);
}

?>