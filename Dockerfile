# Munshi — production image (Next.js standalone server)
# Debian slim, not Alpine: the local search model's ONNX runtime ships glibc binaries.

FROM node:22-bookworm-slim AS deps
WORKDIR /app
# the ONNX runtime's postinstall would fetch CUDA libraries on x64; Munshi runs on CPU
ENV ONNXRUNTIME_NODE_INSTALL=skip \
    npm_config_onnxruntime_node_install=skip
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

FROM node:22-bookworm-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build
# the multilingual search model (~120 MB); optional — the build never fails on it
RUN mkdir -p .models && node scripts/fetch-model.mjs
RUN node scripts/collect-runtime.mjs @huggingface/transformers postgres

FROM node:22-bookworm-slim AS run
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    MODELS_DIR=/app/.models
RUN groupadd --system app && useradd --system --gid app --home /app app
COPY --from=build --chown=app:app /app/public ./public
COPY --from=build --chown=app:app /app/.next/standalone ./
COPY --from=build --chown=app:app /app/.next/static ./.next/static
# runtime-loaded packages for local embeddings (native binaries are not traced into standalone)
COPY --from=build --chown=app:app /app/.runtime/node_modules ./node_modules
COPY --from=build --chown=app:app /app/.models ./.models
USER app
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD node -e "fetch('http://127.0.0.1:3000/api/status').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.js"]
