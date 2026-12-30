FROM node:22.18.0-alpine AS build
WORKDIR /app
COPY package*.json ./
COPY server/package.json server/package.json
COPY client/package.json client/package.json
RUN npm ci --include=dev
COPY client/ client/
COPY server/src server/src
RUN npm run build

FROM node:22.18.0-alpine
WORKDIR /app
COPY package*.json ./
COPY server/package.json server/package.json
COPY client/package.json client/package.json
RUN npm ci --omit=dev
COPY server/src server/src
COPY --from=build /app/client/dist client/dist
ENV NODE_ENV=production
EXPOSE 5000
USER node
CMD ["npm","start"]
