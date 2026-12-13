# ---- PlayPal frontend image (multi-stage build) ----

# Stage 1: "build" - use Node to compile the React app into static files
FROM node:20-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build          # output goes to /app/dist

# Stage 2: "serve" - copy ONLY the built files into a tiny Nginx web server.
# Node and node_modules are left behind, so the final image is very small.
FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
