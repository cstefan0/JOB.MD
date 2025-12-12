<?php
require_once __DIR__ . '/db.php';

header('Content-Type: application/json');

// simple file logging for debug (appends, ensure api/ is writable)
function aj_log($msg){
    $line = '['.date('Y-m-d H:i:s').'] '.(is_string($msg)?$msg:json_encode($msg))."\n";
    // try system temp dir first (usually writable), then try api/ folder as fallback
    $tmp = sys_get_temp_dir();
    $f1 = $tmp . DIRECTORY_SEPARATOR . 'add_job.log';
    @file_put_contents($f1, $line, FILE_APPEND | LOCK_EX);
    $f2 = __DIR__ . DIRECTORY_SEPARATOR . 'add_job.log';
    @file_put_contents($f2, $line, FILE_APPEND | LOCK_EX);
}

$raw = file_get_contents('php://input');
$data = json_decode($raw, true);
if (!$data) {
    http_response_code(400);
    echo json_encode(['error' => 'JSON invalid']);
    exit;
}

$title = trim($data['title'] ?? '');
$description = trim($data['description'] ?? '');
$city = trim($data['city'] ?? '');
$category = trim($data['category'] ?? '');
$job_type = trim($data['job_type'] ?? '');
$salary_min = isset($data['salary_min']) && $data['salary_min'] !== '' ? intval($data['salary_min']) : null;
$salary_max = isset($data['salary_max']) && $data['salary_max'] !== '' ? intval($data['salary_max']) : null;
$remote = !empty($data['remote']) ? 1 : 0;
$profession = trim($data['profession'] ?? '');

if ($title === '') {
    http_response_code(400);
    echo json_encode(['error' => 'Titlul este obligatoriu']);
    aj_log('Validation failed: title empty');
    exit;
}

try {
    aj_log(['received' => $data]);
    $db = getDb();
    // ensure professions table has the profession, get id
    $profession_id = null;
    if ($profession !== '') {
        $stmt = $db->prepare('SELECT id FROM professions WHERE name = :name LIMIT 1');
        $stmt->execute([':name' => $profession]);
        $row = $stmt->fetch(PDO::FETCH_ASSOC);
        if ($row) {
            $profession_id = $row['id'];
        } else {
            $stmt = $db->prepare('INSERT INTO professions (name) VALUES (:name)');
            $stmt->execute([':name' => $profession]);
            $profession_id = $db->lastInsertId();
        }
    }

    $stmt = $db->prepare('INSERT INTO jobs (title, description, city, profession_id, category, job_type, salary_min, salary_max, remote) VALUES (:title, :description, :city, :profession_id, :category, :job_type, :salary_min, :salary_max, :remote)');
    $stmt->execute([
        ':title' => $title,
        ':description' => $description,
        ':city' => $city,
        ':profession_id' => $profession_id,
        ':category' => $category,
        ':job_type' => $job_type,
        ':salary_min' => $salary_min,
        ':salary_max' => $salary_max,
        ':remote' => $remote,
    ]);
    $inserted = $db->lastInsertId();
    aj_log('Inserted job id: '. $inserted);
    echo json_encode(['success' => true, 'message' => 'Oferta a fost adăugată', 'id' => $inserted]);
    exit;
} catch (Exception $e) {
    aj_log('Exception: '.$e->getMessage());
    http_response_code(500);
    echo json_encode(['error' => 'Eroare server: ' . $e->getMessage()]);
    exit;
}

?>
