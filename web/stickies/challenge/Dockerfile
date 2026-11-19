FROM node:20-alpine

WORKDIR /app

COPY js/package.json ./
RUN npm install --omit=dev

COPY . ./

ENV PORT=8080

EXPOSE 8080
RUN addgroup -S stickies && adduser -S -G stickies stickies
RUN chown -R stickies:stickies /app
USER stickies

HEALTHCHECK --interval=15s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://localhost:8080/ || exit 1

CMD ["node", "js/server.js"]
