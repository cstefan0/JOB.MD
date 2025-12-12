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
$id = intval($data['id'] ?? 0);
if ($id <= 0) sendErr('Invalid id', 400);

$first = trim($data['first'] ?? '');
$last = trim($data['last'] ?? '');
$role = trim($data['role'] ?? '');
$city = trim($data['city'] ?? '');
$phone = preg_replace('/\D+/', '', ($data['phone'] ?? ''));
$lang = trim($data['lang'] ?? ($data['language'] ?? 'RO'));
$birth = trim($data['birth'] ?? '');
$email = trim($data['email'] ?? '');

if (!$first || !$last || !$role) sendErr('first, last and role are required', 422);
if ($email && !preg_match('/^[^\s@]+@gmail\.com$/i', $email)) sendErr('Only gmail.com addresses accepted', 422);

try{
    $pdo = getDb();
    // align with existing cvs schema: use 'birthdate' column and omit 'language' if missing
    $stmt = $pdo->prepare('UPDATE cvs SET first_name = ?, last_name = ?, role = ?, city = ?, phone = ?, birthdate = ?, email = ? WHERE id = ?');
    $stmt->execute([$first, $last, $role, $city, $phone, $birth ?: null, $email ?: null, $id]);
    header('Content-Type: application/json');
    echo json_encode(['success' => true, 'id' => $id, 'message' => 'CV actualizat cu succes']);
    exit;
}catch(Exception $e){
    sendErr('Server error: ' . $e->getMessage(), 500);
}

?>
