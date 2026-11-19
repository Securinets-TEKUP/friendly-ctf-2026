FROM php:8-cli-alpine AS builder

RUN apk add --no-cache \
    bzip2-dev \
    libzip-dev \
    openldap-dev \
    composer \
    git \
    && docker-php-ext-install bz2 ldap zip

WORKDIR /usr/src/ifm
COPY ifm-upstream/ ./
RUN composer install --no-interaction --no-progress --optimize-autoloader \
    && php ./compiler.php --languages=all

# IFM 1: the real IFM app runs with its file jail below the web root.
FROM php:8-cli-alpine AS ifm1

RUN apk add --no-cache bzip2-dev libzip-dev openldap-dev zip \
    && docker-php-ext-install bz2 fileinfo ldap posix zip \
    && addgroup -S -g 10001 ifm \
    && adduser -S -D -H -u 10001 -G ifm ifm \
    && mkdir -p /opt/ifm /tmp/ifm \
    && chown root:root /opt/ifm \
    && ln -s /tmp/flag /flag

COPY --from=builder /usr/src/ifm/dist/ifm.php /opt/ifm/index.php
COPY --from=builder /usr/src/ifm/docker/php.ini /opt/ifm/php.ini
COPY radio-homepage.html /opt/ifm/home.html
COPY assets/fonts/ /opt/ifm/fonts/
COPY assets/ifm-logo.jpg assets/ifm-studio.jpg /opt/ifm/assets/
COPY entrypoint.sh /entrypoint.sh

RUN chmod 0555 /entrypoint.sh /opt/ifm/index.php /opt/ifm/php.ini /opt/ifm/home.html \
    && chmod 0444 /opt/ifm/assets/ifm-logo.jpg /opt/ifm/assets/ifm-studio.jpg

USER ifm
EXPOSE 8080
ENTRYPOINT ["/entrypoint.sh"]

# IFM 2: PHP-FPM honors .user.ini in the writable IFM directory.
FROM php:8-fpm-alpine AS ifm2

RUN apk add --no-cache bzip2-dev libzip-dev openldap-dev nginx zip \
    && docker-php-ext-install bz2 fileinfo ldap posix zip \
    && addgroup -S -g 10001 ifm \
    && adduser -S -D -H -u 10001 -G ifm ifm \
    && mkdir -p /opt/ifm /tmp/ifm \
    && chown root:root /opt/ifm \
    && ln -s /tmp/flag /flag

COPY --from=builder /usr/src/ifm/dist/ifm.php /opt/ifm/index.php
COPY radio-homepage.html /opt/ifm/home.html
COPY assets/fonts/ /opt/ifm/fonts/
COPY assets/ifm-logo.jpg assets/ifm-studio.jpg /opt/ifm/assets/
COPY nginx.conf php-fpm.conf php-fpm-pool.conf php.ini /opt/ifm/
COPY entrypoint-fpm.sh /entrypoint.sh

RUN chmod 0555 /entrypoint.sh /opt/ifm/index.php /opt/ifm/nginx.conf \
      /opt/ifm/php-fpm.conf /opt/ifm/php-fpm-pool.conf /opt/ifm/php.ini \
    && chmod 0444 /opt/ifm/assets/ifm-logo.jpg /opt/ifm/assets/ifm-studio.jpg

USER ifm
EXPOSE 8080
ENTRYPOINT ["/entrypoint.sh"]

# IFM 3: Apache mod_php accepts the extracted .htaccess configuration.
FROM php:8-apache AS ifm3

RUN apt-get update \
    && apt-get install -y --no-install-recommends libbz2-dev libzip-dev zip \
    && docker-php-ext-install bz2 posix zip \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --system --gid 10001 ifm \
    && useradd --system --uid 10001 --gid ifm --home-dir /nonexistent --shell /usr/sbin/nologin ifm \
    && mkdir -p /opt/ifm /tmp/ifm \
    && chown root:root /opt/ifm \
    && ln -s /tmp/flag /flag \
    && a2enmod rewrite

COPY --from=builder /usr/src/ifm/dist/ifm.php /opt/ifm/index.php
COPY --from=builder /usr/src/ifm/docker/php.ini /opt/ifm/php.ini
COPY radio-homepage.html /opt/ifm/home.html
COPY assets/fonts/ /opt/ifm/fonts/
COPY assets/ifm-logo.jpg assets/ifm-studio.jpg /opt/ifm/assets/
COPY apache-ifm.conf /etc/apache2/conf-available/ifm.conf
COPY entrypoint-apache.sh /entrypoint.sh

RUN sed -i 's/^Listen 80$/Listen 8080/' /etc/apache2/ports.conf \
    && sed -i 's#DocumentRoot /var/www/html#DocumentRoot /tmp/ifm/public#' /etc/apache2/sites-available/000-default.conf \
    && sed -i 's#APACHE_RUN_USER=www-data#APACHE_RUN_USER=ifm#; s#APACHE_RUN_GROUP=www-data#APACHE_RUN_GROUP=ifm#; s#APACHE_RUN_DIR=/var/run/apache2#APACHE_RUN_DIR=/tmp/apache2/run#; s#APACHE_LOCK_DIR=/var/lock/apache2#APACHE_LOCK_DIR=/tmp/apache2/lock#; s#APACHE_LOG_DIR=/var/log/apache2#APACHE_LOG_DIR=/tmp/apache2/log#; s#APACHE_PID_FILE=/var/run/apache2/apache2.pid#APACHE_PID_FILE=/tmp/apache2/run/apache2.pid#' /etc/apache2/envvars \
    && a2enconf ifm \
    && chmod 0555 /entrypoint.sh /opt/ifm/index.php /opt/ifm/php.ini /opt/ifm/home.html \
    && chmod 0444 /opt/ifm/assets/ifm-logo.jpg /opt/ifm/assets/ifm-studio.jpg

USER ifm
EXPOSE 8080
ENTRYPOINT ["/entrypoint.sh"]
