<?php
// Central configuration for API endpoints. Do NOT commit production credentials.
return [
    // Where contact notifications should be sent. Change to your email.
    'admin_email' => 'no-reply@localhost',

    // Optional: SMTP settings placeholder for PHPMailer integration.
    'smtp' => [
        'host' => 'smtp.gmail.com',
        'port' => 587,
        'username' => '', // your gmail address
        'password' => '', // app password
        'secure' => 'tls'
    ]
];
