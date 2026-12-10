add_header X-Robots-Tag "noindex, nofollow, noarchive" always;
# Optional hardening: restrict the dashboard to your office/VPN IPs.
#   allow 203.0.113.0/24;
#   deny all;
include /etc/nginx/snippets/api-locations.inc;
location / {
  include /etc/nginx/snippets/proxy.inc;
  proxy_pass http://edugate_admin;
}
