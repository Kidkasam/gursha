# ═══ STAGE 1: Build React Production Assets ═══
FROM node:20-alpine AS build

WORKDIR /app

# Install dependencies using clean lockfile
COPY package*.json ./
RUN npm ci

# Copy source code and compile Vite production bundle
COPY . .
ARG VITE_CLOUDFLARE_TURNSTILE_SITE_KEY=""
ARG VITE_APP_RELEASE=""
ENV VITE_CLOUDFLARE_TURNSTILE_SITE_KEY=${VITE_CLOUDFLARE_TURNSTILE_SITE_KEY}
ENV VITE_APP_RELEASE=${VITE_APP_RELEASE}

RUN npm run build

# ═══ STAGE 2: Ultra-Lightweight Production Nginx Server ═══
FROM nginx:alpine

# Copy compiled static assets from build stage
COPY --from=build /app/dist /usr/share/nginx/html

# Copy custom production Nginx configuration with SPA fallback & API proxy
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY nginx-security-headers.conf /etc/nginx/snippets/security-headers.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
