FROM node:20-alpine AS builder
WORKDIR /app

# Variables publiques Vite injectées au build (pas de secrets).
ARG VITE_BACKEND_URL=http://localhost:8080
ARG VITE_API_BASE_URL=/api
ENV VITE_BACKEND_URL=$VITE_BACKEND_URL
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL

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
