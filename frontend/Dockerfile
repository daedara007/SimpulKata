# Stage 1: Build aset statis produksi Vue + Vite
FROM node:24-alpine AS builder

WORKDIR /app

# Salin manifest dependensi terlebih dahulu untuk optimasi layer cache
COPY package*.json ./

# Install dependensi secara deterministik dari package-lock.json
RUN npm ci

# Salin seluruh source code frontend dan build bundle produksi (dist/)
COPY . .
RUN npm run build

# Stage 2: Sajikan aset statis lewat Nginx (tanpa Node.js/Vite dev server di runtime)
FROM nginx:alpine

ENV BACKEND_URL=http://backend:3000 \
    NGINX_ENVSUBST_FILTER=^BACKEND_URL$

# Hapus konfigurasi default Nginx dan pakai template reverse-proxy SimpulKata
RUN rm -f /etc/nginx/conf.d/default.conf
COPY nginx.conf.template /etc/nginx/templates/default.conf.template

# Salin hasil build statis dari stage builder
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 8080

CMD ["nginx", "-g", "daemon off;"]
