#!/usr/bin/env bash
# One-time Ubuntu setup. Read the runbook and inspect Nginx first.
set -Eeuo pipefail
umask 077
cd -- "$(dirname -- "$0")"
root=/var/www/portfolio
unit=kavipriyan-portfolio.service
site=/etc/nginx/sites-available/kavipriyan-portfolio.conf
enabled=/etc/nginx/sites-enabled/zzzz-kavipriyan-portfolio.conf
fail() { printf '%s\n' "$*" >&2; exit 1; }

[[ ${1:-} == provision || ${1:-} == https ]] || fail 'Usage: setup.sh provision|https'
(( EUID != 0 )) || fail 'Run as the deployment user, without sudo.'
for cmd in sudo dig curl ss flock openssl certbot systemctl tar xz sha256sum; do
  command -v "$cmd" >/dev/null || fail "Missing prerequisite: $cmd"
done
bash deploy.sh verify
sudo nginx -t
systemctl is-active --quiet nginx || fail 'Expected an existing active Nginx service.'
config=$(sudo nginx -T 2>/dev/null)
grep -Fq '/etc/nginx/sites-enabled/*' <<<"$config" || fail 'Expected Ubuntu sites-enabled layout.'
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT

if [[ $1 == provision ]]; then
  # Never reuse another application's account, service, data, virtual host or socket.
  for path in "$root" /var/lib/portfolio /etc/portfolio.env /opt/portfolio-node \
              "$site" "$enabled" "/etc/letsencrypt/live/$DOMAIN" "/etc/letsencrypt/renewal/$DOMAIN.conf"; do
    if sudo test -e "$path" || sudo test -L "$path"; then fail "Already exists: $path"; fi
  done
  if getent passwd portfolio-api >/dev/null || getent group portfolio-api >/dev/null; then
    fail 'The portfolio service account or group already exists.'
  fi
  [[ $(systemctl show "$unit" --property=LoadState --value) == not-found ]] || fail 'Unit already exists.'
  listeners=$(ss -H -ltn 'sport = :43127')
  [[ -z $listeners ]] || fail 'Port 43127 is in use.'
  if grep -Fiq "$DOMAIN" <<<"$config"; then fail 'Hostname already present in Nginx.'; fi

  # Install a private Node distribution. Leave system packages, PATH and process managers alone.
  case $(uname -m) in
    x86_64) arch=x64 ;;
    aarch64) arch=arm64 ;;
    *) fail 'Expected x86_64 or aarch64 Ubuntu.' ;;
  esac
  (
    cd "$work"
    base=https://nodejs.org/dist/latest-v24.x
    curl -fsSLO "$base/SHASUMS256.txt"
    grep -E "  node-v24\.[0-9]+\.[0-9]+-linux-$arch\.tar\.xz$" SHASUMS256.txt > checksums
    file=$(awk '{print $2}' checksums)
    curl -fsSLO "$base/$file"
    sha256sum -c checksums
    sudo install -d -m 755 /opt/portfolio-node
    sudo tar -xJf "$file" --no-same-owner --strip-components=1 -C /opt/portfolio-node
  )
  /opt/portfolio-node/bin/node --version
  sudo useradd --system --user-group --home-dir /var/lib/portfolio --no-create-home --shell /usr/sbin/nologin portfolio-api
  sudo install -d -m 755 -o "$(id -un)" -g "$(id -gn)" "$root" "$root/releases"
  ln -s current/dist "$root/dist"
  printf '%s\n' "$DOMAIN" > "$root/.domain"
  openssl rand -hex 32 | sed 's/^/ADMIN_PASSWORD=/' > "$work/portfolio.env"
  sudo install -m 600 "$work/portfolio.env" /etc/portfolio.env
  sudo install -m 644 portfolio.service "/etc/systemd/system/$unit"
  sudo systemctl daemon-reload
  echo 'Provisioned. Run deploy.sh publish next.'
  exit 0
fi

[[ $(cat "$root/.domain") == "$DOMAIN" ]] || fail 'Configured hostname mismatch.'
systemctl is-active --quiet "$unit" || fail 'Publish a healthy portfolio release first.'
[[ -s $root/dist/index.html ]] || fail 'Portfolio build missing.'
sed "s/__DOMAIN__/$DOMAIN/g" nginx.conf > "$work/full"
sed -e '/^# HTTPS/,$d' -e 's/return 308 .*/return 404;/' "$work/full" > "$work/http"

# Only resume a previously created, identical challenge-only site.
if sudo test -e "$site" || sudo test -L "$site" || sudo test -L "$enabled"; then
  [[ $(readlink "$enabled") == "$site" && ! -L $site ]] &&
    sudo cmp -s "$site" "$work/http" || fail 'An existing site differs. Stopping.'
else
  if grep -Fiq "$DOMAIN" <<<"$config" || sudo test -e "$enabled"; then fail 'Hostname or site path already in use.'; fi
  mkdir -p "$root/acme/.well-known/acme-challenge"
  chmod 755 "$root/acme" "$root/acme/.well-known" "$root/acme/.well-known/acme-challenge"
  sudo install -m 644 "$work/http" "$site"
  sudo ln -s "$site" "$enabled"
fi

reload_checked() {
  local report
  report=$(sudo nginx -t 2>&1) || { echo "$report" >&2; return 1; }
  if grep -qi 'conflicting server name' <<<"$report"; then echo "$report" >&2; return 1; fi
  sudo systemctl reload nginx
}
if ! reload_checked; then
  sudo unlink "$enabled"
  sudo unlink "$site"
  fail 'Challenge site failed validation or reload. Check Nginx.'
fi

sudo certbot certonly --webroot -w "$root/acme" --cert-name "$DOMAIN" -d "$DOMAIN" \
  --deploy-hook '/usr/sbin/nginx -t && /usr/bin/systemctl reload nginx'
if sudo test -e "$site.pending" || sudo test -L "$site.pending"; then fail 'Unexpected pending file.'; fi
sudo install -m 644 "$work/full" "$site.pending"
sudo mv -T "$site.pending" "$site"
if ! reload_checked; then
  sudo install -m 644 "$work/http" "$site"
  fail 'HTTPS site failed validation. Restored the HTTP challenge configuration.'
fi
curl -fsS --resolve "$DOMAIN:443:127.0.0.1" "https://$DOMAIN/portfolio.json" >/dev/null
sudo systemctl enable "$unit"
echo "Portfolio is ready at https://$DOMAIN/"
