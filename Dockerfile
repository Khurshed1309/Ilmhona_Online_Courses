FROM node:22-bookworm-slim
RUN --mount=type=secret,id=build_ca,mode=0444 \
    if [ -f /run/secrets/build_ca ]; then \
      ca=/run/secrets/build_ca; \
    else \
      ca=/tmp/ilmhona-build-ca.pem; \
      node -e 'require("node:fs").writeFileSync(process.argv[1], require("node:tls").rootCertificates.join("\n") + "\n", {mode: 0o644})' "$ca"; \
    fi && \
    printf 'Acquire::https::CAInfo "%s";\n' "$ca" > /etc/apt/apt.conf.d/99-build-ca && \
    sed -i 's|http://deb.debian.org|https://deb.debian.org|g' /etc/apt/sources.list.d/debian.sources && \
    apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && \
    rm -rf /var/lib/apt/lists/* /etc/apt/apt.conf.d/99-build-ca /tmp/ilmhona-build-ca.pem

WORKDIR /app
ENV NODE_ENV=production PORT=3000 ILMHONA_DEPLOYMENT=render NEXT_TELEMETRY_DISABLED=1

COPY package.json package-lock.json ./
COPY prisma ./prisma/
RUN --mount=type=secret,id=build_ca \
    if [ -f /run/secrets/build_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/build_ca; fi; \
    npm ci --include=dev && ./node_modules/.bin/prisma generate

COPY --chown=node:node . .
RUN npm run build && chown -R node:node .next

USER node
EXPOSE 3000
CMD ["sh", "scripts/start-render-production.sh"]
