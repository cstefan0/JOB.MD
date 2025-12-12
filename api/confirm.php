<?php
require_once __DIR__ . '/db.php';

$token = $_GET['token'] ?? '';
if (!$token) {
    echo 'Token is missing';
    exit;
}

$pdo = getDb();
$stmt = $pdo->prepare('SELECT id, is_confirmed FROM users WHERE confirm_token = ?');
$stmt->execute([$token]);
$row = $stmt->fetch();
if (!$row) {
    echo 'Invalid or expired token';
    exit;
}
if ($row['is_confirmed']) {
    echo 'Already confirmed. You can login.';
    exit;
}

$update = $pdo->prepare('UPDATE users SET is_confirmed = 1, confirm_token = NULL WHERE id = ?');
$update->execute([$row['id']]);
echo 'Thank you! Your account is confirmed. You can now login.';
?>
