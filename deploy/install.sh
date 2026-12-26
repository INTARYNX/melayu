#!/bin/bash
# Installation unique de melayu.intarynx.com : certificat, puis configuration nginx.
# Envoyé et lancé par « deploy.ps1 -Install ». Relançable. Ne touche à aucun autre site :
# nginx n'est rechargé (jamais redémarré) qu'après un « nginx -t » réussi, sinon tout est remis en place.
#   install.sh <configuration nginx envoyée>
set -euo pipefail
domain=melayu.intarynx.com
conf=/etc/nginx/conf.d/melayu_intarynx_com.conf
webroot=/var/www/_letsencrypt
new=$1

nginx -t 2>/dev/null || { echo "La configuration nginx actuelle est déjà en erreur : rien n'est fait."; nginx -t; exit 1; }

saved=
[ -f "$conf" ] && { saved=$(mktemp); cp "$conf" "$saved"; }
undo() {
    echo "Échec : la configuration précédente est remise."
    if [ -n "$saved" ]; then cat "$saved" > "$conf"; else rm -f "$conf"; fi
    nginx -t && systemctl reload nginx
}
trap undo ERR

if [ ! -s "/etc/letsencrypt/live/$domain/fullchain.pem" ]; then
    echo "== Certificat"
    [ -d "$webroot" ] || { mkdir -p "$webroot"; restorecon -R "$webroot"; }
    # Le temps d'obtenir le certificat : le port 80 seul, avec la vérification de Let's Encrypt.
    cat > "$conf" <<NGINX
server {
    listen 80;
    listen [::]:80;
    server_name $domain;
    location /.well-known/acme-challenge/ { root $webroot; }
    location / { return 404; }
}
NGINX
    nginx -t
    systemctl reload nginx
    certbot certonly --non-interactive --webroot -w "$webroot" --cert-name "$domain" -d "$domain" \
        --deploy-hook "systemctl reload nginx"
fi

echo "== Configuration nginx"
cat "$new" > "$conf"
chmod 644 "$conf"
restorecon "$conf"
nginx -t
systemctl reload nginx
trap - ERR
[ -z "$saved" ] || rm -f "$saved"
echo "== Installé : $domain"
