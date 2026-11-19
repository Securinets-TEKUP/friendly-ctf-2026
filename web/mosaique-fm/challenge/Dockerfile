FROM php:8.2-fpm-alpine

RUN apk add --no-cache nginx bash libzip-dev \
    && docker-php-ext-install zip \
    && rm -f /usr/local/etc/php-fpm.d/*.conf \
    && ln -s /tmp/flag /flag

COPY nginx.conf /etc/nginx/nginx.conf
COPY php-fpm.conf /usr/local/etc/php-fpm.conf
COPY php-fpm-pool.conf /usr/local/etc/php-fpm.d/www.conf
COPY php.ini /usr/local/etc/php/conf.d/zz-challenge.ini
COPY tfm-upstream/tinyfilemanager.php /opt/mosaique/tinyfilemanager.php
COPY tfm-upstream/translation.json /opt/mosaique/translation.json
COPY tfm-upstream/LICENSE /opt/mosaique/LICENSE
COPY tfm-config.php /opt/mosaique/config.php
COPY radio-homepage.html /opt/mosaique/home.html
COPY assets/mosaique-fm-logo.png /opt/mosaique/mosaique-fm-logo.png
COPY entrypoint.sh /entrypoint.sh

RUN chmod 0555 /entrypoint.sh /opt/mosaique/tinyfilemanager.php \
    /opt/mosaique/config.php /opt/mosaique/home.html \
    /opt/mosaique/mosaique-fm-logo.png

USER www-data
EXPOSE 8080
ENTRYPOINT ["/entrypoint.sh"]
