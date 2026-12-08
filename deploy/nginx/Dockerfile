# 1.30.8 is the current stable release and includes the nginx fixes through
# CVE-2026-132779. nginx 1.27 is unsupported and does not.
FROM nginx:1.30.8-alpine3.24
RUN apk upgrade --no-cache
COPY default.conf /etc/nginx/conf.d/default.conf
EXPOSE 8080
