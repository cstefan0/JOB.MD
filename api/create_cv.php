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
if (!$data) sendErr('No input provided or invalid JSON', 400);

$first = trim($data['first'] ?? '');
$last = trim($data['last'] ?? '');
$role = trim($data['role'] ?? '');
$city = trim($data['city'] ?? '');
$phone = preg_replace('/\D+/', '', ($data['phone'] ?? ''));
$lang = trim($data['lang'] ?? ($data['language'] ?? 'RO'));
$birth = trim($data['birth'] ?? '');
$email = trim($data['email'] ?? '');

if (!$first || !$last || !$role) {
    sendErr('first, last and role are required', 422);
}

if ($email && !preg_match('/^[^\s@]+@gmail\.com$/i', $email)) {
    sendErr('Only gmail.com addresses accepted', 422);
}

try{
    $pdo = getDb();
    // create table if missing (consistent schema)
    $pdo->exec("CREATE TABLE IF NOT EXISTS cvs (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        user_id INT UNSIGNED NULL,
        first_name VARCHAR(120),
        last_name VARCHAR(120),
        role VARCHAR(200),
        city VARCHAR(120),
        phone VARCHAR(60),
        birthdate DATE NULL,
        email VARCHAR(255) NULL,
        language VARCHAR(8) DEFAULT 'RO',
        file_path VARCHAR(255) NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX(user_id), INDEX(language)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");

    // Insert only into columns present in older schemas: avoid 'language' if missing
    $stmt = $pdo->prepare('INSERT INTO cvs (first_name, last_name, role, city, phone, birthdate, email) VALUES (?, ?, ?, ?, ?, ?, ?)');
    $stmt->execute([$first, $last, $role, $city, $phone, $birth ?: null, $email ?: null]);
    $id = $pdo->lastInsertId();
    header('Content-Type: application/json');
    echo json_encode(['success' => true, 'id' => $id, 'message' => 'CV salvat cu succes']);
    exit;
}catch(Exception $e){
    sendErr('Server error: ' . $e->getMessage(), 500);
}

?>
