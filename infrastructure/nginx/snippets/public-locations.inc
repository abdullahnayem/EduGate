include /etc/nginx/snippets/api-locations.inc;
location / {
  include /etc/nginx/snippets/proxy.inc;
  proxy_pass http://edugate_web;
}
