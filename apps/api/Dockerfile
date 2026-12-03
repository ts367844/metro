FROM node:20-alpine AS base
WORKDIR /app
COPY package.json tsconfig.base.json ./
COPY packages/shared ./packages/shared
COPY apps/api ./apps/api
RUN npm install --workspaces --if-present
RUN npm run build --workspace=@metrovoice/shared
RUN npm run build --workspace=@metrovoice/api
EXPOSE 4000
CMD ["node", "apps/api/dist/server.js"]
