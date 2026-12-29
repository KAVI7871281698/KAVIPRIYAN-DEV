#!/usr/bin/env bash
# Usage: bash deployment/deploy.sh check|verify|publish|rollback
set -Eeuo pipefail
umask 022
source_dir=$(cd -- "$(dirname -- "$0")/.." && pwd -P)
root=/var/www/portfolio
unit=kavipriyan-portfolio.service
export PATH="/opt/portfolio-node/bin:$PATH"
fail() { printf '%s\n' "$*" >&2; exit 1; }

verify_host() {
  [[ ${DOMAIN:-} =~ ^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.duckdns\.org$ ]] ||
    fail 'Set DOMAIN to your single DuckDNS hostname.'
  [[ ${EXPECTED_IP:-} =~ ^[0-9]+(\.[0-9]+){3}$ ]] || fail 'Set EXPECTED_IP from the EC2 console.'
  local token ip records ipv6
  local -a metadata=(curl -fsS --max-time 5 --noproxy '*')
  token=$("${metadata[@]}" -X PUT http://169.254.169.254/latest/api/token \
    -H 'X-aws-ec2-metadata-token-ttl-seconds: 60')
  ip=$("${metadata[@]}" -H "X-aws-ec2-metadata-token: $token" \
    http://169.254.169.254/latest/meta-data/public-ipv4)
  [[ $ip == "$EXPECTED_IP" ]] || fail "This instance reports $ip, expected $EXPECTED_IP."
  records=$(dig +time=5 +tries=2 +short A "$DOMAIN")
  ipv6=$(dig +time=5 +tries=2 +noall +comments +answer AAAA "$DOMAIN")
  [[ $records == "$ip" && $ipv6 == *"status: NOERROR"* && $ipv6 == *"ANSWER: 0,"* ]] ||
    fail "DNS must return only $ip for $DOMAIN. A='$records'. Check the AAAA response: $ipv6"
  printf 'Verified EC2 IPv4 and DNS for %s (%s)\n' "$DOMAIN" "$ip"
}

build() (
  cd "$1"
  [[ $(node -p 'process.versions.node.split(".")[0]') == 24 ]] || fail 'Use Node.js 24.'
  # Only application sources, never the working tree's dependencies, secrets or inbox.
  cp -R "$source_dir"/{package.json,package-lock.json,index.html,vite.config.js,eslint.config.js,server,src,public} .
  [[ -z $(find . -type l -print -quit) ]] || fail 'Refusing symlinks in the source package.'
  [[ -z $(find public -type f \( -name '.*' -o -name '*.local*' -o -name '*.tmp' -o -name '*.pem' -o -name '*.key' \) -print -quit) ]] ||
    fail 'Remove private or temporary files from public/.'
  export RAYON_NUM_THREADS=1
  npm ci --include=dev --no-audit --no-fund
  npm run lint
  npm test
  npm run build
  for file in dist/index.html dist/favicon.ico dist/portfolio.json dist/assets/*.js dist/assets/*.css dist/assets/*.woff2; do
    [[ -s $file ]] || fail "Missing build output $file"
  done
  node --input-type=module <<'NODE'
import { readFileSync, statSync } from 'node:fs'
const data = JSON.parse(readFileSync('dist/portfolio.json'))
if (data.resume) statSync('dist/resume.pdf')
for (const {image} of data.projects) {
  if (image.startsWith('/uploads/')) statSync('dist' + image)
}
NODE
  npm prune --omit=dev --no-audit --no-fund
  node -e "import('./server/portfolio.mjs')"
)

switch_link() {
  ln -s "$1" "$root/.$2.$$"
  mv -Tf "$root/.$2.$$" "$root/$2"
}

healthy() {
  for attempt in {1..20}; do
    if systemctl is-active --quiet "$unit" &&
       curl --noproxy '*' -fs --max-time 2 http://127.0.0.1:43127/portfolio.json |
         node -e 'if (!Array.isArray(JSON.parse(require("fs").readFileSync(0)).projects)) process.exit(1)' 2>/dev/null; then
      return 0
    fi
    sleep 1
  done
  return 1
}

mode=${1:-check}
case "$mode" in
  check)
    stage=$(mktemp -d)
    trap 'rm -rf -- "$stage"' EXIT
    build "$stage"
    echo 'Isolated build passed. No files published.'
    exit 0 ;;
  verify) verify_host; exit 0 ;;
  publish) verify_host ;;
  rollback) ;;
  *) fail 'Usage: deploy.sh check|verify|publish|rollback' ;;
esac

(( EUID != 0 )) || fail 'Run as the deployment user, without sudo.'
[[ $(realpath -e "$root/releases") == "$root/releases" && -O $root/releases &&
   $(readlink "$root/dist") == current/dist ]] || fail 'Unexpected portfolio layout. See deployment/README.md.'
if [[ $mode == publish ]]; then
  [[ $(cat "$root/.domain") == "$DOMAIN" ]] || fail 'Configured hostname mismatch.'
fi
cmp -s "$source_dir/deployment/portfolio.service" "/etc/systemd/system/$unit" ||
  fail 'The installed portfolio unit must match the reviewed service file.'
exec 9>"$root/.publish.lock"
flock -n 9 || fail 'Another portfolio release is running.'
for link in current previous; do
  if [[ -L $root/$link || -e $root/$link ]]; then
    [[ $(readlink "$root/$link") =~ ^releases/release\.[a-zA-Z0-9]+$ &&
       $(realpath -e "$root/$link") == "$root/$(readlink "$root/$link")" ]] ||
      fail "Unexpected $link target."
  fi
done
old=$(readlink "$root/current" || true)
if [[ $mode == rollback ]]; then
  next=$(readlink "$root/previous") || fail 'No previous release.'
else
  stage=$(mktemp -d "$root/releases/release.XXXXXXXX")
  next="releases/${stage##*/}"
  build "$stage"
  chmod 755 "$stage"
fi
[[ -s $root/$next/dist/index.html && -s $root/$next/server/start.mjs ]] || fail 'Invalid release.'
sudo -v
if [[ -z $old ]]; then
  listeners=$(ss -H -ltn 'sport = :43127')
  [[ -z $listeners ]] || fail 'Port 43127 is already in use. No service changed.'
fi

restore() {
  trap - ERR HUP INT TERM
  echo 'Activation failed. Restoring the prior portfolio release.' >&2
  if [[ -n $old ]]; then
    switch_link "$old" current
    sudo systemctl restart "$unit"
  else
    sudo systemctl stop "$unit"
    unlink "$root/current"
  fi
  exit 1
}
switch_link "$next" current
trap restore ERR HUP INT TERM
sudo systemctl restart "$unit"
healthy
trap - ERR HUP INT TERM
if [[ -n $old ]]; then switch_link "$old" previous; fi
echo "Active portfolio release: $next"
