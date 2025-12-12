<?php
// api/professions.php
require_once __DIR__ . '/db.php';
header('Content-Type: application/json');
try {
    $db = getDb();
    $stmt = $db->query('SELECT id, name FROM professions ORDER BY name');
    $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
    echo json_encode(['data' => $rows]);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Failed to fetch professions', 'details' => $e->getMessage()]);
}
