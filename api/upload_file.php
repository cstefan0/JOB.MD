<?php
// upload_file.php: upload simplu, salvează doar fișierul
require_once __DIR__ . '/db.php';
header('Content-Type: text/plain');
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo "Doar POST!";
    exit;
}
if (empty($_FILES['file'])) {
    echo "Nu s-a trimis niciun fișier.";
    exit;
}
$file = $_FILES['file'];
if ($file['error'] !== UPLOAD_ERR_OK) {
    echo "Eroare la upload: " . $file['error'];
    exit;
}
$ext = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
$allowed = ['pdf','doc','docx'];
if (!in_array($ext, $allowed)) {
    echo "Tip fișier neacceptat.";
    exit;
}
$uploadsDir = __DIR__ . '/../uploads';
if (!is_dir($uploadsDir)) @mkdir($uploadsDir, 0755, true);
$basename = 'file-' . time() . '-' . bin2hex(random_bytes(4)) . '.' . $ext;
$dest = $uploadsDir . DIRECTORY_SEPARATOR . $basename;
if (!move_uploaded_file($file['tmp_name'], $dest)) {
    echo "Nu s-a putut salva fișierul.";
    exit;
}
try {
    $pdo = getDb();
    $pdo->exec("CREATE TABLE IF NOT EXISTS files_upload (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        file_path VARCHAR(255) NOT NULL,
        file_name VARCHAR(255) NOT NULL,
        mime VARCHAR(80) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");
    $stmt = $pdo->prepare('INSERT INTO files_upload (file_path, file_name, mime) VALUES (?, ?, ?)');
    $relPath = 'uploads/' . $basename;
    $stmt->execute([$relPath, $file['name'], $file['type']]);
    echo "Fișier încărcat cu succes!";
} catch(Exception $e) {
    echo "Eroare DB: " . $e->getMessage();
}
?>
