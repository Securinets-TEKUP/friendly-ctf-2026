<?php

declare(strict_types=1);

set_exception_handler(static function (Throwable $exception): void {
    error_log((string) $exception);
    http_response_code(500);
    exit('The cinema encountered an unexpected problem. Please try again.');
});

header('Content-Type: text/html; charset=UTF-8');

session_set_cookie_params([
    'httponly' => true,
    'samesite' => 'Lax',
]);

function db(): PDO
{
    static $pdo = null;

    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $host = getenv('DB_HOST') ?: '127.0.0.1';
    $name = getenv('DB_NAME') ?: 'pathe_tekup';
    $user = getenv('DB_USER') ?: 'pathe';
    $password = getenv('DB_PASSWORD') ?: 'pathepass';
    $dsn = "mysql:host={$host};dbname={$name};charset=utf8mb4";

    for ($attempt = 1; $attempt <= 30; $attempt++) {
        try {
            $pdo = new PDO($dsn, $user, $password, [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
            ]);
            return $pdo;
        } catch (PDOException $exception) {
            if ($attempt === 30) {
                error_log('Database connection failed: ' . $exception->getMessage());
                http_response_code(503);
                exit('The cinema is temporarily unavailable. Please try again shortly.');
            }
            sleep(1);
        }
    }

    throw new RuntimeException('Database connection retry loop ended unexpectedly.');
}
