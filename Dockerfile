FROM node:24-bookworm-slim AS base
ENV NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

FROM base AS build
COPY app ./app
COPY public ./public
COPY server ./server
COPY next.config.mjs ./
RUN npm run build

FROM base AS runtime
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg ca-certificates \
    && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production DEPLOYMENT=render MODE=live MAIL_TRANSPORT=gmail MEDIA_URL=http://127.0.0.1:8080
COPY --from=build --chown=node:node /app/.next ./.next
COPY public ./public
COPY next.config.mjs ./
COPY server ./server
COPY scripts/media.mjs scripts/mail.mjs scripts/doctor.mjs scripts/render.mjs ./scripts/
USER node
EXPOSE 3000
CMD ["node", "scripts/render.mjs"]
