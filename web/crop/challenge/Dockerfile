FROM node:20-alpine

RUN apk add --no-cache imagemagick imagemagick-jpeg imagemagick-webp

RUN addgroup -S app && adduser -S app -G app
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev && rm -rf /root/.npm
COPY . .
RUN mkdir -p /tmp/uploads /tmp/processed && chown -R app:app /app /tmp/uploads /tmp/processed
USER app
EXPOSE 8080
CMD ["node", "server.js"]
