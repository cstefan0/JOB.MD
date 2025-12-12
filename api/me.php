<?php
require_once __DIR__ . '/db.php';
session_start();
if (empty($_SESSION['user_id'])) {
    jsonResponse(['logged_in' => false]);
    exit;
}
$pdo = getDb();
$stmt = $pdo->prepare('SELECT id, email, first_name, last_name, phone FROM users WHERE id = ?');
$stmt->execute([$_SESSION['user_id']]);
$user = $stmt->fetch();
if (!$user) {
    jsonResponse(['logged_in' => false]);
    exit;
}
jsonResponse(['logged_in' => true, 'user' => $user]);
?>
