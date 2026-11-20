<?php
require __DIR__ . '/functions.php';
startAppSession();

$pdo = db();
$movieId = (int) ($_GET['id'] ?? $_POST['movie_id'] ?? 0);
$movie = movie($pdo, $movieId);

if (!$movie) {
    http_response_code(404);
    exit('Movie not found.');
}

$isVip = $movie['status'] === 'vip';
$token = (string) ($_SESSION['reservation_token'] ?? '');
if ($token === '') {
    $token = bin2hex(random_bytes(16));
    $_SESSION['reservation_token'] = $token;
}

$error = null;
$success = null;
$flag = null;
$vipUnlocked = !$isVip || !empty($_SESSION['vip_unlocked']);

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $postedToken = (string) ($_POST['reservation_token'] ?? '');
    if ($postedToken === '' || !hash_equals($token, $postedToken)) {
        $error = 'Please reopen the reservation page and try again.';
    } elseif ($isVip && ($_POST['action'] ?? '') === 'unlock') {
        $password = (string) ($_POST['password'] ?? '');
        $statement = $pdo->prepare(
            'SELECT id FROM vip_access WHERE movie_id = :movie_id AND password = :password LIMIT 1'
        );
        $statement->execute([':movie_id' => $movieId, ':password' => $password]);
        if (!$statement->fetch()) {
            $error = 'Access denied. Please verify the VIP password.';
        } else {
            $_SESSION['vip_unlocked'] = true;
            header('Location: /reserve.php?id=' . $movieId);
            exit;
        }
    } elseif ($isVip && !$vipUnlocked) {
        $error = 'Unlock the VIP reservation before choosing a seat.';
    } else {
        $guestName = trim((string) ($_POST['guest_name'] ?? ''));
        $seat = strtoupper(trim((string) ($_POST['seat_number'] ?? '')));
        $reserved = reservedSeats($pdo, $movieId);

        if ($guestName === '' || !in_array($seat, seatList(), true)) {
            $error = 'Please provide your name and choose a seat.';
        } elseif (in_array($seat, $reserved, true)) {
            $error = 'That seat is already reserved. Please choose another one.';
        } else {
            try {
                $statement = $pdo->prepare(
                    'INSERT INTO reservations (guest_name, movie_id, seat_number, ticket_code)
                     VALUES (:guest_name, :movie_id, :seat_number, :ticket_code)'
                );
                $statement->execute([
                    ':guest_name' => $guestName,
                    ':movie_id' => $movieId,
                    ':seat_number' => $seat,
                    ':ticket_code' => ticketCode(),
                ]);
                unset($_SESSION['reservation_token'], $_SESSION['vip_unlocked']);
                $success = 'Your seat ' . $seat . ' is reserved.';
                if ($isVip) {
                    $flag = getenv('RCTF_FLAG') ?: 'Securinets{p4th3_t3kup_v1p_4cc3ss_gr4nt3d_2026}';
                }
            } catch (PDOException $exception) {
                if (($exception->errorInfo[1] ?? null) === 1062) {
                    $error = 'That seat was just reserved. Please choose another one.';
                } else {
                    throw $exception;
                }
            }
        }
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Reserve <?= escape($movie['title']) ?> | Pathé TEK-UP</title>
    <link rel="stylesheet" href="/style.css">
</head>
<body>
    <header class="site-header">
        <div class="container header-inner">
            <a href="/" class="brand" aria-label="Pathé TEK-UP home">
                <span class="brand-mark">P</span>
                <span>Pathé TEK-UP</span>
            </a>
            <a class="button secondary" href="/">All movies</a>
        </div>
    </header>

    <main>
        <section class="section">
            <div class="container">
                <div class="form-box">
                    <span class="kicker"><?= $isVip ? 'VIP screening' : 'Movie reservation' ?></span>
                    <h1><?= escape($movie['title']) ?></h1>
                    <p class="lead"><?= escape($movie['description']) ?></p>

                    <?php if ($error): ?>
                        <div class="notice error"><?= escape($error) ?></div>
                    <?php elseif ($success): ?>
                        <div class="notice"><?= escape($success) ?></div>
                    <?php endif; ?>

                    <?php if ($flag): ?>
                        <div class="flag-box">FLAG: <?= escape($flag) ?></div>
                    <?php elseif ($isVip && !$vipUnlocked): ?>
                        <div class="notice">Enter the VIP password to continue.</div>
                        <form method="POST" action="/reserve.php?id=<?= $movieId ?>">
                            <input type="hidden" name="movie_id" value="<?= $movieId ?>">
                            <input type="hidden" name="action" value="unlock">
                            <input type="hidden" name="reservation_token" value="<?= escape($token) ?>">
                            <label for="password">VIP password</label>
                            <input id="password" name="password" type="password" required autofocus>
                            <button class="button gold" type="submit">Unlock reservation</button>
                        </form>
                    <?php elseif (!$success): ?>
                        <form method="POST" action="/reserve.php?id=<?= $movieId ?>" class="seat-form">
                            <input type="hidden" name="movie_id" value="<?= $movieId ?>">
                            <input type="hidden" name="reservation_token" value="<?= escape($token) ?>">
                            <label for="guest_name">Your name</label>
                            <input id="guest_name" name="guest_name" type="text" required>
                            <fieldset>
                                <legend>Choose a seat</legend>
                                <div class="seat-grid">
                                    <?php foreach (seatList() as $seat): ?>
                                        <?php $reserved = in_array($seat, reservedSeats($pdo, $movieId), true); ?>
                                        <label class="seat <?= $reserved ? 'reserved' : '' ?>">
                                            <input type="radio" name="seat_number" value="<?= escape($seat) ?>"
                                                <?= $reserved ? 'disabled' : '' ?> required>
                                            <span><?= escape($seat) ?></span>
                                        </label>
                                    <?php endforeach; ?>
                                </div>
                            </fieldset>
                            <button class="button <?= $isVip ? 'gold' : 'primary' ?>" type="submit">
                                Reserve seat
                            </button>
                        </form>
                    <?php endif; ?>
                </div>
            </div>
        </section>
    </main>

    <footer class="footer">
        <div class="container">Pathé TEK-UP — Reserve your seat.</div>
    </footer>
</body>
</html>
