<?php
require_once __DIR__ . '/db.php';
session_start();
session_unset();
session_destroy();
jsonResponse(['success' => true, 'message' => 'Logged out']);
?>
