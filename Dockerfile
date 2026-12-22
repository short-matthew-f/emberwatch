FROM node:24-alpine
WORKDIR /game
COPY package*.json ./
RUN npm ci --omit=dev
COPY server.js road-room.js room-stream.js reports.js report-store.js docker-entry.js ./
COPY public ./public
COPY scripts/precompress.js ./scripts/precompress.js
RUN node scripts/precompress.js
RUN chmod -R a+rX public server.js road-room.js room-stream.js reports.js report-store.js docker-entry.js package.json
EXPOSE 3000
CMD ["node","docker-entry.js"]
