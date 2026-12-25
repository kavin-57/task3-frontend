# Build stage
FROM node:18-alpine as build

WORKDIR /app

# Copy package files
COPY package*.json ./
# Note: this project's package.json puts every dependency (including
# react-scripts, typescript, and the testing libraries needed just to build)
# under "dependencies" rather than "devDependencies", so `npm ci --only=production`
# would not actually skip anything -- it just misleadingly implied it did.
RUN npm ci

# Copy source code
COPY . .
RUN npm run build

# Production stage
FROM nginx:alpine

# Copy built app to nginx
COPY --from=build /app/build /usr/share/nginx/html

# Copy nginx configuration
COPY nginx.conf /etc/nginx/nginx.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
