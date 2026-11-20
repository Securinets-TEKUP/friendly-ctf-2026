<?php
require __DIR__ . '/functions.php';

$pdo = db();
$sort = (string) ($_GET['sort'] ?? 'id');
$movies = homeMovies($pdo, $sort);
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Pathé TEK-UP</title>
    <link rel="stylesheet" href="/style.css">
</head>
<body>
    <header class="site-header">
        <div class="container header-inner">
            <a href="/" class="brand" aria-label="Pathé TEK-UP home">
                <span class="brand-mark">P</span>
                <span>Pathé TEK-UP</span>
            </a>
            <span class="kicker">Now screening</span>
        </div>
    </header>

    <main>
        <section class="hero">
            <div class="container hero-grid">
                <div>
                    <span class="kicker">Pathé TEK-UP</span>
                    <h1>Your next film starts here.</h1>
                    <p class="lead">Choose a movie, reserve your seat, and enjoy the screening.</p>
                </div>
                <div class="hero-visual">
                    <div class="poster-frame">
                        <img src="/images/hacker.jpg" alt="Hacker VIP screening">
                    </div>
                </div>
            </div>
        </section>

        <section class="section">
            <div class="container">
                <div class="section-header">
                    <div>
                        <span class="kicker">The lineup</span>
                        <h2>Choose your movie</h2>
                    </div>
                    <p>Four screenings are available.</p>
                </div>

                <div class="search-wrap">
                    <form method="GET" action="/" class="sort-form">
                        <div class="sort-field">
                            <label for="sort">Sort movies</label>
                            <select id="sort" name="sort">
                                <option value="id" <?= $sort === 'id' ? 'selected' : '' ?>>Movie ID</option>
                                <option value="title" <?= $sort === 'title' ? 'selected' : '' ?>>Title</option>
                                <option value="release_date" <?= $sort === 'release_date' ? 'selected' : '' ?>>Release date</option>
                                <option value="popularity" <?= $sort === 'popularity' ? 'selected' : '' ?>>Popularity</option>
                            </select>
                        </div>
                        <button class="button secondary" type="submit">Sort</button>
                    </form>
                </div>

                <div class="grid movie-grid">
                    <?php foreach ($movies as $movie): ?>
                        <?php $isVip = $movie['status'] === 'vip'; ?>
                        <article class="movie-card">
                            <img src="/images/<?= posterFor((int) $movie['id']) ?>"
                                alt="<?= escape($movie['title']) ?> poster">
                            <div class="movie-body">
                                <div class="meta">
                                    <span><?= escape(date('Y', strtotime($movie['release_date']))) ?></span>
                                    <span class="pill"><?= $isVip ? 'VIP' : 'Public' ?></span>
                                </div>
                                <h3><?= escape($movie['title']) ?></h3>
                                <p><?= escape($movie['description']) ?></p>
                                <a class="button <?= $isVip ? 'gold' : 'primary' ?>"
                                   href="/reserve.php?id=<?= (int) $movie['id'] ?>">
                                    Reserve
                                </a>
                            </div>
                        </article>
                    <?php endforeach; ?>
                </div>
            </div>
        </section>
    </main>

    <footer class="footer">
        <div class="container">Pathé TEK-UP — Reserve your seat.</div>
    </footer>
</body>
</html>
