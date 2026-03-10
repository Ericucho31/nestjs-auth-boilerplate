FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
# Si se está usando pnpm localmente y no existe package-lock.json, `npm ci` fallará.
# Por lo tanto, cambiamos a `npm install` para hacerlo más seguro.
RUN npm install
COPY . .
RUN npm run build

FROM node:20-alpine AS production
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
# Se instala solo lo de producción
RUN npm install --omit=dev && npm cache clean --force
COPY --from=builder /app/dist ./dist
EXPOSE 3000
USER node
CMD ["node", "dist/main"]
