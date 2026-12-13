# ---- PlayPal API image ----
# Small official Node.js image based on Alpine Linux
FROM node:20-alpine

# All following commands run inside /app in the container
WORKDIR /app

# Copy only the package files first: Docker caches this layer, so
# `npm ci` re-runs only when dependencies change (faster rebuilds).
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# Now copy the source code
COPY src ./src

# Document the port the app listens on
EXPOSE 5000

# Start the server
CMD ["node", "src/index.js"]
