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

FROM php:8-cli-alpine AS runtime

RUN apk add --no-cache bzip2-dev libzip-dev openldap-dev zip \
    && docker-php-ext-install bz2 fileinfo ldap posix zip \
    && addgroup -S -g 10001 ifm \
    && adduser -S -D -H -u 10001 -G ifm ifm \
    && mkdir -p /opt/ifm \
    && chown root:root /opt/ifm \
    && ln -s /tmp/flag /flag

RUN mkdir -p /opt/ifm/assets

COPY --from=builder /usr/src/ifm/dist/ifm.php /opt/ifm/index.php
COPY --from=builder /usr/src/ifm/docker/php.ini /opt/ifm/php.ini
COPY radio-homepage.html /opt/ifm/home.html
COPY assets/fonts/ /opt/ifm/fonts/
COPY assets/ifm-logo.jpg assets/ifm-studio.jpg /opt/ifm/assets/
COPY entrypoint.sh /entrypoint.sh

RUN chmod 0555 /entrypoint.sh /opt/ifm/index.php /opt/ifm/php.ini /opt/ifm/home.html \
    && chmod 0444 /opt/ifm/assets/ifm-logo.jpg /opt/ifm/assets/ifm-studio.jpg

ENV IFM_AUTH=0 \
    IFM_ROOT_DIR=/tmp/ifm/jail \
    IFM_TMP_DIR=/tmp

USER ifm
EXPOSE 8080
ENTRYPOINT ["/entrypoint.sh"]
