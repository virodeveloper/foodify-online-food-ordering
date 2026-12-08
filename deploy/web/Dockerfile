# Foodify web tier: builds both React apps and serves them with nginx,
# which also reverse-proxies /api to the API container.
# Build context = repository root.

FROM node:22-alpine AS frontend
WORKDIR /build
COPY Frontend/package.json Frontend/package-lock.json ./
RUN npm ci
COPY Frontend/ ./
RUN npm run build

FROM node:22-alpine AS admin
WORKDIR /build
COPY Admin/package.json Admin/package-lock.json ./
RUN npm ci
COPY Admin/ ./
RUN npm run build

FROM nginx:1.27-alpine
COPY deploy/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=frontend /build/dist /usr/share/nginx/html
COPY --from=admin /build/dist /usr/share/nginx/html/admin
EXPOSE 80
