FROM node:20-alpine

WORKDIR /app

# Copy dependency files first (for layer caching)
COPY package*.json ./
RUN npm install

# Copy the rest of the React code
COPY . .

EXPOSE 5173

# Start Vite dev server with --host flag so Windows can open it
CMD ["npm", "run", "dev", "--", "--host"]
