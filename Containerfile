# The program with its variables. Accounts are in /data, and passwords come from outside.
# Caddy, on the same machine, takes care of HTTPS and serves the page.
FROM docker.io/library/node:26.12.1-trixie AS build
WORKDIR /app
# To compile sqlite3, whose build tool still needs Python's old distutils.
RUN apt-get update && apt-get install -y --no-install-recommends python3-setuptools
COPY backend/package.json backend/package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund

FROM docker.io/library/node:26.12.1-trixie-slim
ENV NODE_ENV=production HTTPS_PORT=3003 DB_PATH=/app/vars/oaivars.db DB_USER_PATH=/data/users.db
WORKDIR /app
COPY --from=build /app/node_modules node_modules
COPY backend/package.json ./
COPY backend/src src
COPY backend/vars vars
USER 3003:3003
EXPOSE 3003
CMD ["node", "src/app.js"]
