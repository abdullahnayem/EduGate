# Shared by the public and admin virtual hosts: the API is reachable same-origin under /api and /media.
location = /api/v1/auth/login            { limit_req zone=api_auth burst=5 nodelay;  include /etc/nginx/snippets/proxy.inc; proxy_pass http://edugate_api; }
location = /api/v1/auth/forgot-password  { limit_req zone=api_auth burst=3 nodelay;  include /etc/nginx/snippets/proxy.inc; proxy_pass http://edugate_api; }
location = /api/v1/auth/reset-password   { limit_req zone=api_auth burst=3 nodelay;  include /etc/nginx/snippets/proxy.inc; proxy_pass http://edugate_api; }
location ~ ^/api/v1/(enquiries|consultations|contact)/?$ {
  limit_req zone=api_forms burst=5 nodelay;
  include /etc/nginx/snippets/proxy.inc;
  proxy_pass http://edugate_api;
}
location /api/ {
  limit_req zone=api_general burst=60 nodelay;
  include /etc/nginx/snippets/proxy.inc;
  proxy_pass http://edugate_api;
}
location /media/ {
  include /etc/nginx/snippets/proxy.inc;
  proxy_pass http://edugate_api;
}
# Health and Swagger stay internal to the Docker network.
location /health/  { return 404; }
location /swagger  { return 404; }
