# Use a Node.js base image
FROM node:24-alpine

# Set the working directory inside the container
WORKDIR /app

# Copy package.json and package-lock.json (if it exists)
COPY package*.json ./

# Install project dependencies.  Don't use --omit=dev here if you need dev deps for build
RUN npm install

# Copy the rest of the application code
COPY . .

# API URL is baked into the bundle at build time by Vite
ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL

# Build the React app using Vite
RUN npm run build

# Use a smaller Nginx image for serving static files
FROM nginx:alpine

# Copy the build output from the previous stage
COPY --from=0 /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Expose port 80 for the Nginx server
EXPOSE 80

# Start Nginx
CMD ["nginx", "-g", "daemon off;"]