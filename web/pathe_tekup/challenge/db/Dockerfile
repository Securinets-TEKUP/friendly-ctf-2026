FROM mysql:8.0.36

COPY 00-init.sql /docker-entrypoint-initdb.d/00-init.sql
COPY 01-vip.sql /docker-entrypoint-initdb.d/01-vip.sql
