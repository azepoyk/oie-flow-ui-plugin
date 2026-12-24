# syntax=docker/dockerfile:1.7


# OIE 4.7.0 with Web Support (using azepoyk/oie-web-client-enchanced WAR), Role Based Access Control and Flow UI.
ARG BUSYBOX_IMAGE=busybox:1.37.0-glibc@sha256:42a9ff19af33811ee466b24c66384461d37c32dcc28d1d27d49b8aca816bd5ee
ARG NODE_IMAGE=node:22.12.0-alpine
ARG OIE_VERSION=4.7.0
ARG OIE_TGZ_URL=https://github.com/OpenIntegrationEngine/engine/releases/download/v${OIE_VERSION}/oie_unix_4_7_0.tar.gz
ARG OIE_TGZ_SHA256=ab08558873dc6be1e474afaacc46efe94d29c945cd3381c10d0ae548ecb429de
ARG WEBSUPPORT_VERSION=1.4.1
ARG WEBSUPPORT_ZIP_URL=https://github.com/azepoyk/oie-web-support-enchanced-plugin/releases/download/v${WEBSUPPORT_VERSION}/websupport-${WEBSUPPORT_VERSION}.zip
ARG WEBSUPPORT_ZIP_SHA256=f4ed658c474b0a3682bc83e3739031b9673905c4c1215e7ef116f111350601ea
ARG RBAC_VERSION=1.4.0
ARG RBAC_ZIP_URL=https://github.com/diridium-com/role-based-access-control/releases/download/v${RBAC_VERSION}/rbac-${RBAC_VERSION}.zip
ARG RBAC_ZIP_SHA256=bb9c7f3a5878c103ed5632d8052abad25df4da8056002bdda907eac8f1ca7bff

FROM curlimages/curl:8.21.0 AS downloads
ARG OIE_TGZ_URL
ARG OIE_TGZ_SHA256
ARG WEBSUPPORT_ZIP_URL
ARG WEBSUPPORT_ZIP_SHA256
ARG RBAC_ZIP_URL
ARG RBAC_ZIP_SHA256

# Official OIE 4.7.0 release archive, verified by SHA-256.
RUN curl --fail --silent --show-error --location --max-time 300 \
      "${OIE_TGZ_URL}" \
      --output /tmp/oie.tar.gz \
    && echo "${OIE_TGZ_SHA256}  /tmp/oie.tar.gz" | sha256sum -c -

# Plugin archives, verified by SHA-256.
# Web Support Enhanced (azepoyk), bundling oie-web-client-enchanced.
RUN curl --fail --silent --show-error --location --max-time 300 \
      "${WEBSUPPORT_ZIP_URL}" \
      --output /tmp/websupport.zip \
    && echo "${WEBSUPPORT_ZIP_SHA256}  /tmp/websupport.zip" | sha256sum -c -

# Role Based Access Control (diridium-com), for OIE 4.7.0.
RUN curl --fail --silent --show-error --location --max-time 300 \
      "${RBAC_ZIP_URL}" \
      --output /tmp/rbac.zip \
    && echo "${RBAC_ZIP_SHA256}  /tmp/rbac.zip" | sha256sum -c -

FROM ${BUSYBOX_IMAGE} AS oie-dist
COPY --from=downloads /tmp/oie.tar.gz /tmp/oie.tar.gz
RUN mkdir -p /tmp/oie-extract /opt/engine \
    && tar -xzf /tmp/oie.tar.gz -C /tmp/oie-extract \
    && if [ -f /tmp/oie-extract/oieserver ]; then \
         cp -a /tmp/oie-extract/. /opt/engine/; \
       else \
         TOP="$(find /tmp/oie-extract -mindepth 1 -maxdepth 1 -type d | head -n 1)"; \
         cp -a "$TOP"/. /opt/engine/; \
       fi \
    && rm -rf /opt/engine/cli-lib /opt/engine/mirth-cli-launcher.jar /opt/engine/mccommand \
              /opt/engine/manager-lib /opt/engine/mirth-manager-launcher.jar /opt/engine/mcmanager \
              /tmp/oie-extract /tmp/oie.tar.gz \
    && chmod +x /opt/engine/configure-from-env /opt/engine/oieserver

FROM ${BUSYBOX_IMAGE} AS plugins
COPY --from=downloads /tmp/*.zip /downloads/
RUN mkdir -p /extensions \
    && for zip in /downloads/*.zip; do unzip -q "$zip" -d /extensions; done \
    && chmod -R go-w /extensions

FROM ${NODE_IMAGE} AS flow-ui
WORKDIR /build
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund
COPY build.mjs LICENSE ./
COPY tools ./tools
COPY extension ./extension
COPY src ./src
RUN node build.mjs

FROM eclipse-temurin:21.0.9_10-jre-alpine
RUN apk add --no-cache bash \
    && addgroup -S engine \
    && adduser -S -g engine engine \
    && mkdir -p /opt/engine/appdata /opt/engine/custom-extensions \
    && chown -R engine:engine /opt/engine
WORKDIR /opt/engine
COPY --from=oie-dist --chown=engine:engine /opt/engine/ /opt/engine/
COPY --from=plugins --chown=engine:engine /extensions/ /opt/engine/extensions/
COPY --from=flow-ui --chown=engine:engine /build/dist/flow-ui/ /opt/engine/extensions/flow-ui/
VOLUME /opt/engine/appdata
VOLUME /opt/engine/custom-extensions
EXPOSE 8443
USER engine
ENTRYPOINT ["./configure-from-env"]
CMD ["./oieserver"]
LABEL org.opencontainers.image.title="OIE 4.7.0, Web Support, RBAC and Flow UI (demo)"
