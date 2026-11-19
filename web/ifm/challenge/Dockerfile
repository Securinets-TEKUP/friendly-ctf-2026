FROM composer:2 AS composer

FROM php:8.2-cli-bookworm AS builder

RUN apt-get update \
    && apt-get install -y --no-install-recommends libbz2-dev libzip-dev libldap-dev git \
    && docker-php-ext-install bz2 ldap zip \
    && rm -rf /var/lib/apt/lists/*

COPY --from=composer /usr/bin/composer /usr/local/bin/composer

WORKDIR /usr/src/ifm
COPY ifm-upstream/ ./
RUN composer install --no-interaction --no-progress --optimize-autoloader \
    && php ./compiler.php --languages=all

FROM php:8.2-fpm-bookworm AS fpm

FROM php:8.2-apache-bookworm AS runtime

RUN apt-get update \
    && apt-get install -y --no-install-recommends nginx zip libbz2-dev libzip-dev libldap-dev \
    && docker-php-ext-install bz2 fileinfo ldap posix zip \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --system --gid 10001 ifm \
    && useradd --system --uid 10001 --gid ifm --home-dir /nonexistent --shell /usr/sbin/nologin ifm \
    && mkdir -p /opt/ifm /tmp/ifm \
    && ln -s /tmp/flag /flag \
    && a2enmod rewrite \
    && a2dissite 000-default \
    && sed -i 's/^Listen 80$/# Listen 80/' /etc/apache2/ports.conf \
    && sed -i 's#APACHE_RUN_USER=www-data#APACHE_RUN_USER=ifm#; s#APACHE_RUN_GROUP=www-data#APACHE_RUN_GROUP=ifm#; s#APACHE_RUN_DIR=/var/run/apache2#APACHE_RUN_DIR=/tmp/apache2/run#; s#APACHE_LOCK_DIR=/var/lock/apache2#APACHE_LOCK_DIR=/tmp/apache2/lock#; s#APACHE_LOG_DIR=/var/log/apache2#APACHE_LOG_DIR=/tmp/apache2/log#; s#APACHE_PID_FILE=/var/run/apache2/apache2.pid#APACHE_PID_FILE=/tmp/apache2/run/apache2.pid#' /etc/apache2/envvars

COPY --from=builder /usr/src/ifm/dist/ifm.php /opt/ifm/index.php
COPY --from=fpm /usr/local/sbin/php-fpm /usr/local/sbin/php-fpm
COPY radio-homepage.html /opt/ifm/home.html
COPY assets/fonts/ /opt/ifm/fonts/
COPY assets/ifm-logo.jpg assets/ifm-studio.jpg /opt/ifm/assets/
COPY nginx.conf php-fpm.conf php-fpm-pool.conf php.ini apache-ifm.conf /opt/ifm/
COPY entrypoint.sh /entrypoint.sh

RUN cp /opt/ifm/apache-ifm.conf /etc/apache2/conf-available/ifm.conf \
    && a2enconf ifm \
    && chmod 0555 /entrypoint.sh /opt/ifm/index.php /opt/ifm/home.html \
      /opt/ifm/nginx.conf /opt/ifm/php-fpm.conf /opt/ifm/php-fpm-pool.conf \
      /opt/ifm/php.ini /etc/apache2/conf-available/ifm.conf \
    && chmod 0444 /opt/ifm/assets/ifm-logo.jpg /opt/ifm/assets/ifm-studio.jpg

USER ifm
EXPOSE 8080
ENTRYPOINT ["/entrypoint.sh"]
