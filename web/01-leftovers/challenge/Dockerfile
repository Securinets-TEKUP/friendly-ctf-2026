FROM python:3.12-slim

# git is needed only to build the leaked history at image-build time
RUN apt-get update && apt-get install -y --no-install-recommends git \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /site
COPY site/ /site/
COPY build-git.sh /tmp/build-git.sh

# Flag is baked into git history (static challenge). Override with --build-arg FLAG=...
ARG FLAG="Securinets{f4k3_fl4g_f0r_t3st1ng}"
RUN FLAG="$FLAG" sh /tmp/build-git.sh && rm /tmp/build-git.sh

# Serve the whole /site directory (including the exposed /backup/.git)
RUN useradd --no-create-home --shell /usr/sbin/nologin postcard \
    && chown -R postcard:postcard /site
USER postcard

EXPOSE 8080
CMD ["python3", "-m", "http.server", "8080", "--directory", "/site"]
