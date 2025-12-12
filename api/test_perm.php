<?php
// Test permisiuni scriere uploads
$file = __DIR__ . '/../uploads/test_perm.txt';
$res = @file_put_contents($file, "Test permisiuni " . date('Y-m-d H:i:s'));
if ($res === false) {
    echo "NU se poate scrie în uploads! Verifică permisiunile folderului.";
} else {
    echo "Scriere OK! Permisiuni corecte.";
}
?>
