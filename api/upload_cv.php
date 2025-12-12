fetch('/JOBMD/api/upload_cv.php', { ... })<form action="/JOBMD/api/upload_cv.php" ...><?php

// Debug log helper
function debug_log($msg) {
    file_put_contents(__DIR__ . '/../uploads/debug_upload.log', date('Y-m-d H:i:s') . ' ' . $msg . "\n", FILE_APPEND);
}

// Debug: afișează erori direct pe ecran
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);
require_once __DIR__ . '/db.php';


header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: Content-Type');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }


function sendErr($msg, $code = 400){
    debug_log('ERROR: ' . $msg);
    header('Content-Type: application/json');
    http_response_code($code);
    echo json_encode(['error' => $msg]);
    exit;
}


if (empty($_FILES['cvfile'])) {
    sendErr('No file uploaded ($_FILES empty)', 400);
}


$file = $_FILES['cvfile'];
debug_log('File upload received: ' . print_r($file, true));
if ($file['error'] !== UPLOAD_ERR_OK) {
    sendErr('Upload error code: ' . $file['error'], 500);
}


$max = 5 * 1024 * 1024; // 5MB
if ($file['size'] > $max) sendErr('File too large (max 5MB)', 413);


$allowed = [
    'application/pdf' => 'pdf',
    'application/msword' => 'doc',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document' => 'docx'
];


$finfo = finfo_open(FILEINFO_MIME_TYPE);
$mime = finfo_file($finfo, $file['tmp_name']);
finfo_close($finfo);
debug_log('Detected mime: ' . $mime);

if (!array_key_exists($mime, $allowed)) {
    // try extension check as fallback
    $ext = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
    debug_log('Extension fallback: ' . $ext);
    if (!in_array($ext, ['pdf','doc','docx'])) sendErr('Unsupported file type', 415);
    $ext = $ext;
} else {
    $ext = $allowed[$mime];
}


$uploadsDir = __DIR__ . '/../uploads';
if (!is_dir($uploadsDir)) {
    debug_log('Uploads dir missing, creating...');
    @mkdir($uploadsDir, 0755, true);
}

$basename = 'cv-' . time() . '-' . bin2hex(random_bytes(4)) . '.' . $ext;
$dest = $uploadsDir . DIRECTORY_SEPARATOR . $basename;
debug_log('Saving file to: ' . $dest);

if (!move_uploaded_file($file['tmp_name'], $dest)) {
    sendErr('Failed to move uploaded file (move_uploaded_file)', 500);
}


try{
    $pdo = getDb();
    debug_log('DB connection OK');
    // ensure table exists
    $pdo->exec("CREATE TABLE IF NOT EXISTS cvs (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        user_id INT UNSIGNED NULL,
        first_name VARCHAR(120),
        last_name VARCHAR(120),
        role VARCHAR(200),
        city VARCHAR(120),
        phone VARCHAR(60),
        birth DATE NULL,
        language VARCHAR(8) DEFAULT 'RO',
        file_path VARCHAR(255) NULL,
        file_name VARCHAR(255) NULL,
        mime VARCHAR(80) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");

    // Preia datele personale din POST/FORM
    $stmt = $pdo->prepare('INSERT INTO cvs (file_path, file_name, mime) VALUES (?, ?, ?)');
    $relPath = 'uploads/' . $basename;
    debug_log('Insert SQL: ' . $relPath . ', ' . $file['name'] . ', ' . $mime);
    try {
        $stmt->execute([$relPath, $file['name'], $mime]);
        $id = $pdo->lastInsertId();
        debug_log('Insert OK, id=' . $id);
        header('Content-Type: application/json');
        echo json_encode(['success' => true, 'id' => $id, 'path' => $relPath, 'message' => 'CV fișier încărcat cu succes']);
        exit;
    } catch(Exception $e) {
        header('Content-Type: text/plain');
        echo 'EROARE SQL: ' . $e->getMessage();
        exit;
    }
}catch(Exception $e){
    debug_log('DB ERROR: ' . $e->getMessage());
    sendErr('Server error: ' . $e->getMessage(), 500);
}

?>
