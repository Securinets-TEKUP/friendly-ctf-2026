FROM node:20-bookworm


RUN apt-get update && \
    DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
        default-mysql-server \
        default-mysql-client \
        openssl \
        procps \
        netcat-traditional && \
    rm -rf /var/lib/apt/lists/*


RUN useradd --create-home --shell /bin/bash appuser

WORKDIR /app


COPY package.json package-lock.json ./
RUN npm ci

# ---- Copy the rest of the project ----
COPY . .

# ---- Production build (done once at image build time, not at container start) ----
ENV NEXT_TELEMETRY_DISABLED=1
RUN npx prisma generate && npm run build

# Compile the seed script once here, so the container does not need tsx
# (TypeScript compiled at runtime) on every boot.
RUN node_modules/.bin/tsc prisma/seed.ts --outDir prisma/dist --module commonjs --target es2020 --esModuleInterop --skipLibCheck

# Small MariaDB footprint (see mariadb-low-mem.cnf)
COPY mariadb-low-mem.cnf /etc/mysql/mariadb.conf.d/99-low-mem.cnf

# entrypoint.sh does the actual startup sequence (still runs as root, since it
# needs to start mysqld; it drops to `appuser` for the app/prisma commands)
COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

# Make sure mysql's data dir exists and is owned correctly
RUN mkdir -p /var/lib/mysql /var/run/mysqld && \
    chown -R mysql:mysql /var/lib/mysql /var/run/mysqld

# App code + node_modules should be owned by the non-root user, since prisma
# and next start will run as that user
RUN chown -R appuser:appuser /app

EXPOSE 20020

ENTRYPOINT ["/entrypoint.sh"]
