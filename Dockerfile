FROM node:20-alpine AS builder
WORKDIR /app

# Variables publiques Vite injectées au build (Access Key Unsplash = Client-ID navigateur).
ARG VITE_BACKEND_URL=http://localhost:8080
ARG VITE_API_BASE_URL=/api
ARG VITE_UNSPLASH_ACCESS_KEY=
ARG VITE_RECAPTCHA_SITE_KEY=
ENV VITE_BACKEND_URL=$VITE_BACKEND_URL
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
ENV VITE_UNSPLASH_ACCESS_KEY=$VITE_UNSPLASH_ACCESS_KEY
ENV VITE_RECAPTCHA_SITE_KEY=$VITE_RECAPTCHA_SITE_KEY

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# Durcissement ANSSI : image Nginx non-privilégiée
FROM nginxinc/nginx-unprivileged:stable-alpine

COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 8080

CMD ["nginx", "-g", "daemon off;"]
