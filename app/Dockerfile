# The web container (ATLAS.md §4.2): the Next.js app as a standalone server, behind Caddy on the same origin.
# Build: docker build --secret id=ravennight_token,env=RAVENNIGHT_TOKEN --build-arg NEXT_PUBLIC_ATLAS_EDITION=pro -t atlas-web app
FROM node:22-bookworm-slim@sha256:e9f565d32859f0cbfb52125eafe8be39390f24dac302dc3cdf566e8ba3ab21ee AS build
RUN corepack enable
# git fetches the ravennight dependency, which lives in a private repository.
RUN apt-get update && apt-get install -y --no-install-recommends git ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
# The token reaches git only for this step: it is not stored in any layer.
RUN --mount=type=secret,id=ravennight_token,required=true \
    GIT_CONFIG_COUNT=1 \
    GIT_CONFIG_KEY_0="url.https://x-access-token:$(cat /run/secrets/ravennight_token)@github.com/.insteadOf" \
    GIT_CONFIG_VALUE_0=https://github.com/ \
    pnpm install --frozen-lockfile
COPY . .
# The edition is fixed at build time: Core builds do not contain the Pro screens (src/lib/edition.ts).
ARG NEXT_PUBLIC_ATLAS_EDITION=core
# "live" talks to the Go server through Caddy; without it the app runs on demo data.
ARG NEXT_PUBLIC_ATLAS_API=live
ENV NEXT_PUBLIC_ATLAS_EDITION=${NEXT_PUBLIC_ATLAS_EDITION} NEXT_PUBLIC_ATLAS_API=${NEXT_PUBLIC_ATLAS_API} NEXT_TELEMETRY_DISABLED=1
RUN pnpm build

FROM gcr.io/distroless/nodejs22-debian12:nonroot@sha256:13593b7570658e8477de39e2f4a1dd25db2f836d68a0ba771251572d23bb4f8e
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build --chown=65532:65532 /app/.next/standalone ./
COPY --from=build --chown=65532:65532 /app/.next/static ./.next/static
COPY --from=build --chown=65532:65532 /app/public ./public
USER nonroot
EXPOSE 3000
CMD ["server.js"]
