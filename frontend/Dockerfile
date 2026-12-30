FROM nginx:alpine

# Replace default Nginx config with CampusFix config
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy static frontend assets only
COPY *.html /usr/share/nginx/html/
COPY css /usr/share/nginx/html/css
COPY js /usr/share/nginx/html/js
COPY assets /usr/share/nginx/html/assets

EXPOSE 80

HEALTHCHECK --interval=10s --timeout=5s --start-period=5s --retries=3 \
    CMD ["sh", "-c", "wget -q --spider http://127.0.0.1/ || exit 1"]
