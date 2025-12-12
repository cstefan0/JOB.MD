<?php
// api/search.php
require_once __DIR__ . '/db.php';

// Allow CORS for development (optional)
header('Content-Type: application/json');
// header('Access-Control-Allow-Origin: *');

$db = getDb();

// Read parameters (GET or POST)
$q = isset($_GET['q']) ? trim($_GET['q']) : (isset($_POST['q']) ? trim($_POST['q']) : '');
$city = isset($_GET['city']) ? trim($_GET['city']) : (isset($_POST['city']) ? trim($_POST['city']) : '');
$profession = isset($_GET['profession']) ? trim($_GET['profession']) : (isset($_POST['profession']) ? trim($_POST['profession']) : '');
$job_type = isset($_GET['type']) ? trim($_GET['type']) : (isset($_POST['type']) ? trim($_POST['type']) : '');
$min_salary = isset($_GET['min_salary']) ? intval($_GET['min_salary']) : (isset($_POST['min_salary']) ? intval($_POST['min_salary']) : 0);
$remote = isset($_GET['remote']) ? intval($_GET['remote']) : (isset($_POST['remote']) ? intval($_POST['remote']) : null);
$page = isset($_GET['page']) ? max(1,intval($_GET['page'])) : 1;
$limit = isset($_GET['limit']) ? max(1,min(100,intval($_GET['limit']))) : 20;
$offset = ($page - 1) * $limit;

// Build SQL with safe parameters
$where = [];
$params = [];

if ($q !== '') {
    // search in title, description
    $where[] = "(j.title LIKE :q OR j.description LIKE :q)";
    $params[':q'] = "%$q%";
}
if ($city !== '') {
    $where[] = "j.city = :city";
    $params[':city'] = $city;
}
if ($profession !== '') {
    // allow profession by name or id
    if (ctype_digit($profession)) {
        $where[] = "j.profession_id = :profId";
        $params[':profId'] = intval($profession);
    } else {
        $where[] = "p.name LIKE :profName";
        $params[':profName'] = "%$profession%";
    }
}
if ($job_type !== '') {
    $where[] = "j.job_type = :jobType";
    $params[':jobType'] = $job_type;
}
if ($min_salary > 0) {
    $where[] = "(j.salary_min >= :minSalary OR j.salary_max >= :minSalary)";
    $params[':minSalary'] = $min_salary;
}
if ($remote !== null && ($remote === 0 || $remote === 1)) {
    $where[] = "j.remote = :remote";
    $params[':remote'] = $remote;
}

$where_sql = '';
if (count($where) > 0) {
    $where_sql = 'WHERE ' . implode(' AND ', $where);
}

$sql = "SELECT j.id, j.title, j.description, j.city, j.category, j.job_type, j.salary_min, j.salary_max, j.remote, p.id as profession_id, p.name as profession_name
FROM jobs j
LEFT JOIN professions p ON p.id = j.profession_id
" . $where_sql . "
ORDER BY j.created_at DESC
LIMIT :limit OFFSET :offset";

try {
    $stmt = $db->prepare($sql);
    // bind params
    foreach ($params as $k => $v) {
        $stmt->bindValue($k, $v);
    }
    $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
    $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
    $stmt->execute();
    $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
    echo json_encode(['data' => $rows, 'page' => $page, 'limit' => $limit]);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Query failed', 'details' => $e->getMessage()]);
}

?>