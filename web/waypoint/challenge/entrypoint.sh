#!/bin/bash
set -e

DB_NAME="my_app"

echo "==> [1/6] Preparing MySQL data directory..."
if [ ! -d "/var/lib/mysql/mysql" ]; then
  mariadb-install-db --user=mysql --datadir=/var/lib/mysql --auth-root-authentication-method=normal >/dev/null
fi

echo "==> [2/6] Starting MySQL server..."
mysqld_safe --datadir=/var/lib/mysql --skip-networking=0 --bind-address=127.0.0.1 &

# Wait until MySQL is ready to accept connections
until mysqladmin ping -h127.0.0.1 --silent >/dev/null 2>&1; do
  echo "    waiting for mysql..."
  sleep 1
done

echo "==> [3/6] Creating database/user (idempotent)..."
mysql -u root <<-EOSQL
  ALTER USER 'root'@'localhost' IDENTIFIED BY '';
  CREATE USER IF NOT EXISTS 'root'@'127.0.0.1' IDENTIFIED BY '';
  CREATE USER IF NOT EXISTS 'root'@'%' IDENTIFIED BY '';
  GRANT ALL PRIVILEGES ON *.* TO 'root'@'localhost' WITH GRANT OPTION;
  GRANT ALL PRIVILEGES ON *.* TO 'root'@'127.0.0.1' WITH GRANT OPTION;
  GRANT ALL PRIVILEGES ON *.* TO 'root'@'%' WITH GRANT OPTION;
  CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\`;
  FLUSH PRIVILEGES;
EOSQL

cd /app

echo "==> [4/5] npx prisma migrate deploy (as appuser)"
su appuser -c "cd /app && node_modules/.bin/prisma migrate deploy"

# prisma generate + next build already ran at image build time (Dockerfile)

echo "==> [5/5] seed (precompiled at build time, as appuser)"
su appuser -c "cd /app && node prisma/dist/seed.js"

echo "==> Starting app in production mode on port 20020 (as appuser)"
# Run next directly (no npm wrapper process kept in memory)
exec su appuser -c "cd /app && NODE_ENV=production exec node_modules/.bin/next start -H 0.0.0.0 -p 20020"
