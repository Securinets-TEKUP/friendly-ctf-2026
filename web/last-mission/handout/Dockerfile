FROM node:20-alpine
RUN addgroup -S app && adduser -S app -G app
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev && rm -rf /root/.npm
COPY . .
RUN mkdir -p /tmp/uploads && chown -R app:app /app /tmp/uploads
USER app
EXPOSE 8080
CMD ["node", "server.js"]
