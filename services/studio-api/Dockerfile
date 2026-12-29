FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY services/studio-api/ ./
EXPOSE 8080
USER node
CMD ["node", "server.mjs"]
