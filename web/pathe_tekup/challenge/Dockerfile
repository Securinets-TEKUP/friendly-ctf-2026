FROM debian:bookworm-slim

ENV DEBIAN_FRONTEND=noninteractive

RUN apt-get update \
    && apt-get install -y --no-install-recommends apache2 libapache2-mod-php8.2 php8.2-mysql mariadb-server mariadb-client \
    && a2enmod php8.2 \
    && printf 'ServerName localhost\n' > /etc/apache2/conf-available/servername.conf \
    && a2enconf servername \
    && sed -i 's/^Listen 80$/Listen 8080/' /etc/apache2/ports.conf \
    && sed -i 's/:80>/:8080>/' /etc/apache2/sites-available/000-default.conf \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /var/www/html
COPY app/ /var/www/html/
COPY db/00-init.sql /docker-entrypoint-initdb.d/00-init.sql
COPY db/01-vip.sql /docker-entrypoint-initdb.d/01-vip.sql

RUN rm -f /var/www/html/index.html

CMD ["sh", "-c", "mkdir -p /run/mysqld && chown -R mysql:mysql /run/mysqld /var/lib/mysql && if [ ! -d /var/lib/mysql/mysql ]; then mariadb-install-db --user=mysql --datadir=/var/lib/mysql; fi && mysqld_safe --datadir=/var/lib/mysql --bind-address=127.0.0.1 & for i in $(seq 1 60); do mariadb-admin ping --silent && break; sleep 1; done && mariadb-admin ping --silent && mariadb < /docker-entrypoint-initdb.d/00-init.sql && mariadb < /docker-entrypoint-initdb.d/01-vip.sql && mariadb -e \"CREATE USER IF NOT EXISTS 'pathe'@'127.0.0.1' IDENTIFIED BY 'pathepass'; GRANT ALL PRIVILEGES ON pathe_tekup.* TO 'pathe'@'127.0.0.1'; FLUSH PRIVILEGES;\" && exec apachectl -D FOREGROUND"]

EXPOSE 8080
