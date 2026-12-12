FROM node:22-slim

WORKDIR /app

COPY package.json ./
COPY server/package*.json ./server/
COPY client/package*.json ./client/

RUN npm install --omit=dev && npm --prefix server install --omit=dev && npm --prefix client install

COPY . .

RUN npm --prefix client run build

ENV NODE_ENV=production
ENV PORT=8080

EXPOSE 8080

CMD ["npm", "start"]
