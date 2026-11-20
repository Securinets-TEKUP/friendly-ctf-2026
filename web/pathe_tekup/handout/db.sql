CREATE DATABASE IF NOT EXISTS pathe_tekup;
USE pathe_tekup;

CREATE TABLE movies (
    id INT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    status ENUM('public', 'vip') NOT NULL,
    release_date DATE NOT NULL,
    popularity INT NOT NULL
);

CREATE TABLE vip_access (
    id INT PRIMARY KEY AUTO_INCREMENT,
    movie_id INT NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL
);

CREATE TABLE reservations (
    id INT PRIMARY KEY AUTO_INCREMENT,
    guest_name VARCHAR(255) NOT NULL,
    movie_id INT NOT NULL,
    ticket_code VARCHAR(64) NOT NULL UNIQUE,
    seat_number VARCHAR(4) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_movie_seat (movie_id, seat_number)
);

INSERT INTO movies (id, title, description, status, release_date, popularity) VALUES
    (1, 'Sahbek Rajel', 'Une comédie tunisienne pleine de surprises, d’amitié et de situations complètement inattendues.', 'public', '2024-03-15', 92),
    (2, 'Startup', 'Une équipe ambitieuse tente de transformer une idée brillante en la prochaine grande réussite.', 'public', '2023-11-23', 89),
    (3, 'Weekend', 'Un simple weekend entre amis devient une aventure mémorable que personne ne pourra oublier.', 'public', '2024-02-04', 94),
    (4, 'Hacker', 'Une chasse numérique commence lorsqu’un hacker anonyme infiltre le système privé du cinéma.', 'vip', '2025-01-17', 99);

