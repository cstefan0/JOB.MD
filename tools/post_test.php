<?php
$url = 'http://localhost/JOBMD/api/create_cv.php';
$data = [
  'first' => 'CmdTest',
  'last' => 'User',
  'role' => 'Dev',
  'city' => 'Chisinau',
  'phone' => '067123456',
  'birth' => '1990-01-01',
  'email' => 'cmd.test@gmail.com',
  'lang' => 'RO'
];
$options = [
  'http' => [
    'header'  => "Content-type: application/json\r\n",
    'method'  => 'POST',
    'content' => json_encode($data),
    'ignore_errors' => true
  ]
];
$context  = stream_context_create($options);
$result = file_get_contents($url, false, $context);
if ($result === FALSE) {
  echo "Request failed\n";
} else {
  echo $result . "\n";
}
?>