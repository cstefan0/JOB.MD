<?php
require_once __DIR__ . '/db.php';
header('Access-Control-Allow-Origin: *');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { exit; }

// simple logger for login attempts
function llog($m){
	$line = '['.date('Y-m-d H:i:s').'] '.(is_string($m)?$m:json_encode($m))."\n";
	@file_put_contents(sys_get_temp_dir().DIRECTORY_SEPARATOR.'login.log', $line, FILE_APPEND|LOCK_EX);
	@file_put_contents(__DIR__.DIRECTORY_SEPARATOR.'login.log', $line, FILE_APPEND|LOCK_EX);
}

// optional: send login notification email using PHPMailer if SMTP configured
function send_login_notification($toEmail, $toName, $code = null){
	$cfg = @include __DIR__ . '/config.php';
	if(!is_array($cfg) || empty($cfg['smtp']['username']) || empty($cfg['smtp']['password'])){
		return false; // SMTP not configured
	}
	// load composer autoload
	$autoload = __DIR__ . '/../vendor/autoload.php';
	if(!file_exists($autoload)) return false;
	require_once $autoload;
	try{
		$mail = new PHPMailer\PHPMailer\PHPMailer(true);
		$smtp = $cfg['smtp'];
		$mail->isSMTP();
		$mail->Host = $smtp['host'] ?? 'smtp.gmail.com';
		$mail->SMTPAuth = true;
		$mail->Username = $smtp['username'];
		$mail->Password = $smtp['password'];
		$mail->SMTPSecure = $smtp['secure'] ?? 'tls';
		$mail->Port = $smtp['port'] ?? 587;
		$mail->setFrom($cfg['admin_email'] ?? $smtp['username'], 'JobJob');
		$mail->addAddress($toEmail, $toName ?: '');
		$mail->Subject = 'Autentificare pe JobJob';
		$body = "Bună,\n\nTe-ai autentificat recent pe JobJob cu contul: {$toEmail}.";
		if ($code) {
			$body .= "\n\nCodul tău de autentificare este: {$code} (valabil 10 minute).";
		}
		$body .= "\n\nDacă nu ai fost tu, schimbă parola imediat.\n\nDacă ai nevoie de ajutor, contactează suportul.";
		$mail->Body = $body;
		$mail->send();
		return true;
	}catch(Exception $e){
		llog('PHPMailer error: '. $e->getMessage());
		return false;
	}
}

$data = json_decode(file_get_contents('php://input'), true);
if (!$data) { jsonResponse(['error' => 'No input'], 400); exit; }

$email = filter_var($data['email'] ?? '', FILTER_SANITIZE_EMAIL);
$password = $data['password'] ?? '';

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) { jsonResponse(['error' => 'Invalid email'], 400); }
if (!$password) { jsonResponse(['error' => 'Password required'], 400); }

$pdo = getDb();
// Ensure we can reference the user email later; use the provided $email variable
$stmt = $pdo->prepare('SELECT id, password_hash, is_confirmed, first_name, last_name FROM users WHERE email = ?');
try{
	$stmt->execute([$email]);
}catch(Exception $e){
	llog('Exception during user select: '. $e->getMessage());
	jsonResponse(['error'=>'DB error'],500);
	exit;
}
$user = $stmt->fetch();
if (!$user) { llog('Login failed: user not found '. $email); jsonResponse(['error' => 'Invalid credentials'], 401); exit; }

if (!password_verify($password, $user['password_hash'])) { llog('Login failed: invalid password for '. $email); jsonResponse(['error' => 'Invalid credentials'], 401); exit; }
// Allow login even if the account is not confirmed.
// If you want to enforce email confirmation later, restore the check below.
// if (!$user['is_confirmed']) { jsonResponse(['error' => 'Please confirm your email before logging in'], 403); }

// Instead of creating a session immediately, issue a one-time numeric code (2FA via email)
llog(['login_verified' => ['email' => $email, 'user_id' => $user['id']]]);

// ensure login_codes table exists
try{
	$pdo->exec("CREATE TABLE IF NOT EXISTS login_codes (
		id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
		user_id INT UNSIGNED NOT NULL,
		code VARCHAR(10) NOT NULL,
		expires_at DATETIME NOT NULL,
		created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
		INDEX(user_id), INDEX(code)
	) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");
}catch(Exception $e){ llog('Could not ensure login_codes table: '. $e->getMessage()); }

// generate 6-digit code
$code = str_pad(random_int(0, 999999), 6, '0', STR_PAD_LEFT);
$expires = (new DateTime())->modify('+10 minutes')->format('Y-m-d H:i:s');
try{
	$ins = $pdo->prepare('INSERT INTO login_codes (user_id, code, expires_at) VALUES (?, ?, ?)');
	$ins->execute([$user['id'], $code, $expires]);
	llog('Login code generated for '.$email.': '.$code);
}catch(Exception $e){ llog('Exception inserting login code: '. $e->getMessage()); jsonResponse(['error'=>'Server error'],500); exit; }

// send code via email (best-effort). Use the known $email and include the code in the notification.
$sent = false;
try{ $sent = send_login_notification($email, trim(($user['first_name'] ?? '') . ' ' . ($user['last_name'] ?? '')), $code); }catch(Exception $e){ llog('send_login_notification exception: '.$e->getMessage()); }
if(!$sent){
	$subject = 'Codul tău de autentificare JobJob';
	$body = "Codul tau de autentificare este: {$code}\nExpira in 10 minute.";
	@mail($email, $subject, $body, "From: no-reply@jobjob.local\r\nReply-To: no-reply@jobjob.local\r\n");
}

jsonResponse(['success' => true, 'two_factor' => true, 'message' => 'Un cod a fost trimis pe email. Verifică căsuța poștală.']);

?>
