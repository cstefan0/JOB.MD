<?php
// Copy this file to `config.php` and fill the settings to enable SMTP notifications.
return [
  // Administrator email that receives contact messages
  'admin_email' => 'admin@example.com',

  // SMTP settings (optional). If you provide these and install PHPMailer via Composer,
  // the app will send email notifications.
  'smtp' => [
    'host' => 'smtp.example.com',
    'username' => 'smtp-user@example.com',
    'password' => 'smtp-password-or-app-password',
    'port' => 587,
    'secure' => 'tls' // 'tls' or 'ssl'
  ]
];
