<?php
require_once __DIR__ . '/db.php';

$cfg = [];
if (file_exists(__DIR__ . '/config.php')) {
    $cfg = include __DIR__ . '/config.php';
}

header('Content-Type: application/json');

$raw = file_get_contents('php://input');
$data = json_decode($raw, true);
if (!$data) {
    http_response_code(400);
    echo json_encode(['error' => 'JSON invalid']);
    exit;
}

$name = trim($data['name'] ?? '');
$email = trim($data['email'] ?? '');
$subject = trim($data['subject'] ?? 'Mesaj de pe site');
$message = trim($data['message'] ?? '');

// Basic validation
if ($name === '' || $email === '' || $message === '') {
    http_response_code(400);
    echo json_encode(['error' => 'Completează toate câmpurile obligatorii.']);
    exit;
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    http_response_code(400);
    echo json_encode(['error' => 'Email invalid.']);
    exit;
}

try {
    $pdo = getDb();
    // create messages table if missing
    $createSql = "CREATE TABLE IF NOT EXISTS messages (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(200) NOT NULL,
      email VARCHAR(200) NOT NULL,
      subject VARCHAR(255) DEFAULT NULL,
      message TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;";
    $pdo->exec($createSql);

    $stmt = $pdo->prepare("INSERT INTO messages (name, email, subject, message) VALUES (:name, :email, :subject, :message)");
    $stmt->execute([':name' => $name, ':email' => $email, ':subject' => $subject, ':message' => $message]);

    // best-effort email notification
    $adminEmail = $cfg['admin_email'] ?? 'no-reply@localhost';
    $mailSubject = "[JobJob] Mesaj contact: " . ($subject ?: 'Fara subiect');
    $body = "Nume: $name\nEmail: $email\n\nMesaj:\n$message";
    $mailOk = false;
    // Prefer SMTP via PHPMailer if configured and installed via Composer
    $smtpCfg = $cfg['smtp'] ?? [];
    $vendorAutoload = __DIR__ . '/../vendor/autoload.php';
    if (!empty($smtpCfg['username']) && !empty($smtpCfg['password']) && file_exists($vendorAutoload)) {
        require_once $vendorAutoload;
        try {
            $mail = new \PHPMailer\PHPMailer\PHPMailer(true);
            $mail->isSMTP();
            $mail->Host = $smtpCfg['host'] ?? 'smtp.gmail.com';
            $mail->SMTPAuth = true;
            $mail->Username = $smtpCfg['username'];
            $mail->Password = $smtpCfg['password'];
            $mail->SMTPSecure = $smtpCfg['secure'] ?? 'tls';
            $mail->Port = $smtpCfg['port'] ?? 587;
            $from = $cfg['admin_email'] ?? $smtpCfg['username'];
            $mail->setFrom($from, 'JobJob');
            $mail->addAddress($adminEmail);
            $mail->addReplyTo($email, $name);
            $mail->Subject = $mailSubject;
            $mail->Body = $body;
            $mail->send();
            $mailOk = true;
        } catch (\PHPMailer\PHPMailer\Exception $ex) {
            if (is_writable(__DIR__)) {
                error_log(date('[Y-m-d H:i:s] ') . "PHPMailer send error: " . $ex->getMessage() . "\n", 3, __DIR__ . '/contact-errors.log');
            }
            $mailOk = false;
        }
    } else {
        // Fallback to PHP mail() when SMTP is not configured or PHPMailer not installed
        $headers = 'From: ' . $email . "\r\n" . 'Reply-To: ' . $email . "\r\n" . 'X-Mailer: PHP/' . phpversion();
        if (function_exists('mail')) {
            @$mailOk = mail($adminEmail, $mailSubject, $body, $headers);
        }
    }

    // Always return a simple success message to the client. Notification delivery is best-effort and
    // logged server-side; avoid confusing the user with mail server details.
    echo json_encode(['success' => true, 'message' => 'Mesaj salvat. Mulțumim!']);
    exit;
} catch (Exception $e) {
    // log error to file for debugging in local environment
    if (is_writable(__DIR__)) {
        error_log(date('[Y-m-d H:i:s] ') . "Contact error: " . $e->getMessage() . "\n", 3, __DIR__ . '/contact-errors.log');
    }
    http_response_code(500);
    echo json_encode(['error' => 'Eroare server. Vezi log pentru detalii.']);
    exit;
}

?>
