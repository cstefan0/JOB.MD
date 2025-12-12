<?php
require_once __DIR__ . '/db.php';

// Allow CORS from local dev; remove or tighten in production
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: Content-Type');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

// simple logger: writes to system temp and project api folder
function rlog($m){
    $line = '['.date('Y-m-d H:i:s').'] '.(is_string($m)?$m:json_encode($m))."\n";
    @file_put_contents(sys_get_temp_dir().DIRECTORY_SEPARATOR.'register.log', $line, FILE_APPEND|LOCK_EX);
    @file_put_contents(__DIR__.DIRECTORY_SEPARATOR.'register.log', $line, FILE_APPEND|LOCK_EX);
}

$data = json_decode(file_get_contents('php://input'), true);
if (!$data) {
    rlog('No input provided or invalid JSON');
    jsonResponse(['error' => 'No input provided'], 400);
    exit;
}

$email = filter_var($data['email'] ?? '', FILTER_SANITIZE_EMAIL);
$password = $data['password'] ?? '';
$first = trim($data['first'] ?? '');
$last = trim($data['last'] ?? '');
$phone = trim($data['phone'] ?? '');

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    rlog('Invalid email: '. $email);
    jsonResponse(['error' => 'Invalid email'], 400);
    exit;
}
if (strlen($password) < 6) {
    rlog('Password too short for email: '. $email);
    jsonResponse(['error' => 'Password must be at least 6 characters'], 400);
    exit;
}

$pdo = getDb();
// check if exists
try{
    $stmt = $pdo->prepare('SELECT id FROM users WHERE email = ?');
    $stmt->execute([$email]);
    if ($stmt->fetch()) {
        rlog('Email already registered: '. $email);
        jsonResponse(['error' => 'Email already registered'], 409);
        exit;
    }
} catch (Exception $e) {
    rlog('Exception checking existing user: '. $e->getMessage());
    jsonResponse(['error' => 'DB error'], 500);
    exit;
}

$hash = password_hash($password, PASSWORD_DEFAULT);
$token = bin2hex(random_bytes(16));

$insert = $pdo->prepare('INSERT INTO users (email, password_hash, first_name, last_name, phone, confirm_token, is_confirmed) VALUES (?, ?, ?, ?, ?, ?, 0)');
try {
    rlog(['register_attempt' => ['email'=>$email, 'first'=>$first, 'last'=>$last, 'phone'=>$phone]]);
    $insert->execute([$email, $hash, $first, $last, $phone, $token]);
    // send confirmation email
    $confirmUrl = sprintf('%s://%s%s/api/confirm.php?token=%s', isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off' ? 'https' : 'http', $_SERVER['HTTP_HOST'], rtrim(dirname($_SERVER['REQUEST_URI']), '/\\'), $token);
    $subject = 'Confirmă-ți contul JobJob';
    $message = "Bună!\n\nTe rugăm să confirmi contul tău JobJob: $confirmUrl\n\nDacă nu ai solicitat această înregistrare, ignoră acest email.";
    // Use mail() for demo; consider PHPMailer and SMTP for reliability
    @mail($email, $subject, $message, "From: no-reply@jobjob.local\r\nReply-To: no-reply@jobjob.local\r\n");
    rlog('User created: '. $email);
    jsonResponse(['success' => true, 'message' => 'Registered. Check your email for confirmation.']);
} catch (Exception $e) {
    rlog('Exception creating user: '. $e->getMessage());
    jsonResponse(['error' => 'Failed to create user: ' . $e->getMessage()], 500);
}

?>
