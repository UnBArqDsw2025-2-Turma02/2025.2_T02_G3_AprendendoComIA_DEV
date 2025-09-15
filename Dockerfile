FROM node:18-alpine

# Set working directory
WORKDIR /app

COPY package*.json ./
COPY yarn.lock* ./

RUN if [ -f yarn.lock ]; then yarn install --frozen-lockfile; else yarn install; fi

# Copy source code
COPY . .

# Dev image: do not build; run next dev

# Expose port
EXPOSE 3000

# Start the application
CMD ["yarn", "dev"]