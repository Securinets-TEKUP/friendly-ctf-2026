<?php

declare(strict_types=1);

require_once __DIR__ . '/config.php';

function startAppSession(): void
{
    if (session_status() !== PHP_SESSION_ACTIVE) {
        session_start();
    }
}

function escape(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES, 'UTF-8');
}

function publicMovies(PDO $pdo, string $query, string $sort): array
{
    $search = '%' . trim($query) . '%';

    // Intentional challenge vulnerability: sort is an ORDER BY expression supplied by the player.
    $sql = "SELECT id, title, description, release_date, popularity
            FROM movies
            WHERE status = 'public' AND title LIKE :query
            ORDER BY {$sort}";
    $statement = $pdo->prepare($sql);
    $statement->execute([':query' => $search]);

    return $statement->fetchAll();
}

function homeMovies(PDO $pdo, string $sort): array
{
    // Intentional challenge vulnerability: sort is an ORDER BY expression supplied by the player.
    $statement = $pdo->query(
        "SELECT id, title, description, release_date, status
         FROM movies
         ORDER BY {$sort}"
    );

    return $statement->fetchAll();
}

function movie(PDO $pdo, int $id): ?array
{
    $statement = $pdo->prepare('SELECT * FROM movies WHERE id = :id LIMIT 1');
    $statement->execute([':id' => $id]);
    $result = $statement->fetch();

    return $result ?: null;
}

function posterFor(int $id): string
{
    return match ($id) {
        1 => 'sahbek_rajel.jpg',
        2 => 'startup.jpg',
        3 => 'weekend.jpg',
        default => 'hacker.jpg',
    };
}

function ticketCode(): string
{
    return strtoupper(bin2hex(random_bytes(6)));
}

function seatList(): array
{
    return ['A1', 'A2', 'A3', 'A4', 'B1', 'B2', 'B3', 'B4', 'C1', 'C2', 'C3', 'C4'];
}

function reservedSeats(PDO $pdo, int $movieId): array
{
    $statement = $pdo->prepare(
        'SELECT seat_number FROM reservations WHERE movie_id = :movie_id AND seat_number IS NOT NULL'
    );
    $statement->execute([':movie_id' => $movieId]);

    return array_column($statement->fetchAll(), 'seat_number');
}
