# Portfolio on EC2

These steps target **Ubuntu 22.04 or 24.04**, Bash, systemd, a sudo-capable deployment user, an existing working Nginx installation with `/etc/nginx/sites-enabled/*`, and a dedicated IPv4 DuckDNS hostname. Run the server commands only when you approve deployment. No AWS API keys or DuckDNS token are needed by the app.

## 1. Confirm the target before connecting

- In **EC2 → Instances**, select the existing instance by its ID. Check the instance's current public IPv4, OS, SSH username and key. The supplied address `16.4.38.132` is unverified. A public DNS lookup alone cannot prove which instance owns it.
- In [DuckDNS](https://www.duckdns.org/), sign in, claim your own portfolio name and set its IPv4 to the confirmed EC2 address. Use `kavipriyan.duckdns.org` only if that is your registered name. It returned NXDOMAIN during preparation. Keep FutureByte's hostname and records unchanged. Use a dedicated A record and no AAAA record for this IPv4 configuration. Wait for DNS to propagate.
- Review the instance's security group and host firewall. Public traffic should reach TCP 80 and 443. Keep SSH restricted to your trusted IP. Keep port 43127 private. Preserve existing FutureByte rules. If the public IP changes after a stop/start, update DuckDNS and the verification value before deploying again.
- Record a working FutureByte URL and its normal response for comparison. Check that no other Nginx host serves all of `/var/www`, that no pending Nginx changes would be activated by a reload, and that the existing defaults for ports 80 and 443 are already defined and loaded before this new site. Stop if these assumptions are wrong.

## 2. Transfer only the application source

The prepared `portfolio-source.tar.gz` contains the working tree's application code, public assets, package lock and deployment files. It excludes Git history, local environments, dependencies, the local inbox and build output. To recreate it after edits, use the following PowerShell commands at the repository root. Inspect the archive list before transferring it. Never put private files in `public/`.

```powershell
tar.exe -czf portfolio-source.tar.gz package.json package-lock.json index.html eslint.config.js vite.config.js src server public deployment
tar.exe -tf portfolio-source.tar.gz
$ip = Read-Host 'EC2 public IPv4 confirmed in AWS'
$key = Read-Host 'Full path to the EC2 .pem file'
$target = "ubuntu@$ip"
scp.exe -i $key .\portfolio-source.tar.gz "${target}:~/portfolio-source.tar.gz"
ssh.exe -i $key $target
```

Verify the SSH host key using your trusted instance record. The following commands run in the EC2 shell. Keep the same shell open. Each deployment uses a fresh source directory, leaving existing apps untouched.

```bash
cat /etc/os-release
uname -m
df -h /var/www /var/lib
free -h
sudo nginx -t
sudo nginx -T 2>&1 | grep -E 'server_name|listen |root |alias |sites-enabled|proxy_pass'
sudo ss -ltnp
systemctl is-active nginx
command -v curl dig ss flock openssl certbot tar xz sha256sum
```

Review the output locally. Confirm the web server is Nginx on the host, has the Ubuntu include layout, and handles IPv4 ports 80 and 443. The installer reserves loopback port 43127 for this app. Check memory and disk headroom for a Vite build alongside FutureByte. Stop on a conflict, an unsupported OS, insufficient capacity, or a different reverse proxy layout.

If prerequisites are missing, first simulate the package operation. Install only the tools you need. If Certbot is already installed through snap or another method, omit it from both commands. Avoid upgrades, removals or service restarts affecting FutureByte. Only proceed after reviewing the simulated transaction.

```bash
sudo apt-get update
sudo apt-get -s install --no-upgrade curl ca-certificates dnsutils xz-utils openssl certbot
# Only when needed and the preview is acceptable
sudo apt-get install --no-upgrade curl ca-certificates dnsutils xz-utils openssl certbot
```

## 3. Extract and verify the instance and domain

Set these values to your verified hostname and public address. The candidate values below will fail verification until DNS and EC2 agree.

```bash
export DOMAIN='kavipriyan.duckdns.org'
export EXPECTED_IP='16.4.38.132'
SOURCE=$(mktemp -d "$HOME/portfolio-source.XXXXXXXX")
tar -xzf "$HOME/portfolio-source.tar.gz" -C "$SOURCE"
cd "$SOURCE"
dig +short A "$DOMAIN"
dig +short AAAA "$DOMAIN"
bash deployment/deploy.sh verify
```

Verification uses [EC2 IMDSv2](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/configuring-instance-metadata-service.html) and [public-ipv4](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/ec2-instance-metadata.html) from the instance. The result must match `EXPECTED_IP` and the only A record. An unresolved name, unexpected IPv6 answer, or unavailable metadata stops the script. Keep IMDSv2 protections enabled. Verify public DNS from another network as well.

## 4. First deployment

Run each step only if the previous one succeeded. Use your normal SSH user. The scripts request sudo for system tasks. Review the scripts and dry-run the build if desired with `bash deployment/deploy.sh check` on a Linux machine with Node 24. Check mode builds in a temporary directory and never publishes.

```bash
bash deployment/setup.sh provision &&
bash deployment/deploy.sh publish &&
bash deployment/setup.sh https
```

- **provision** checks for conflicting paths, hostnames, services, usernames and ports. It downloads the official Node 24 Linux distribution for x64 or ARM64, checks its SHA-256 against the [release checksums](https://nodejs.org/dist/latest-v24.x/SHASUMS256.txt) and installs it privately at `/opt/portfolio-node`. It creates the unprivileged `portfolio-api` user, release directories, a root-only `/etc/portfolio.env` with a generated admin password, and the `kavipriyan-portfolio.service` systemd unit. It leaves global Node, PM2, other services and other Nginx files alone. Run provision once. If interrupted, inspect the named resources before continuing.
- **publish** runs `npm ci`, lint, the integration tests, `npm run build`, output checks and production dependency pruning inside a new release. A lock prevents concurrent publishing. It switches `current` atomically, restarts only the portfolio service and checks `/portfolio.json` over loopback. A failed service check restores the previous release. On the first activation a failed start leaves the portfolio unpublished.
- **https** renders the domain into a separate `/etc/nginx/sites-available/kavipriyan-portfolio.conf` with a final-order symlink in `sites-enabled`. It serves just the challenge path over HTTP during certificate issuance. Certbot prompts for the account email and terms if necessary. It uses [webroot](https://eff-certbot.readthedocs.io/en/stable/using.html#webroot) with `--cert-name "$DOMAIN"`, so the installer never asks Certbot to rewrite other sites. It checks Nginx before each [graceful reload](https://nginx.org/en/docs/control.html), activates the HTTPS site and HTTP redirect, and enables the portfolio service on boot. A graceful reload re-reads all enabled files. Keep unrelated changes out of this window.
- If issuance fails, check public DNS, port 80, and the [HTTP-01 challenge](https://letsencrypt.org/docs/challenge-types/#http-01-challenge). Correct the problem and rerun only `bash deployment/setup.sh https` with the same environment. It accepts only the exact bootstrap configuration it created. If HTTPS is already installed, inspect the service and certificate instead of rerunning setup.

## 5. Verify the release and HTTPS

```bash
sudo nginx -t
sudo systemctl status kavipriyan-portfolio.service --no-pager
readlink -f /var/www/portfolio/dist
curl -fsSI "http://$DOMAIN/projects"
for route in / /about /projects /contact /admin /portfolio.json /resume.pdf; do
  curl -fsS -o /dev/null -w '%{http_code} %{content_type} ' "https://$DOMAIN$route" && echo "$route"
done
curl -sS -o /dev/null -w '%{http_code}\n' "https://$DOMAIN/api/admin/session"
sudo certbot certificates --cert-name "$DOMAIN"
sudo certbot renew --cert-name "$DOMAIN" --dry-run
systemctl list-timers --all | grep -i certbot
```

Expect HTTP 308 to the matching HTTPS URL, 200 for the site routes, JSON for the portfolio, PDF for the résumé and 401 for the unauthenticated admin session. The selected certificate's deploy hook validates and reloads Nginx after successful renewal. Confirm your existing Certbot scheduler runs. On a fresh Ubuntu apt install with no other scheduler, enable the packaged timer with `sudo systemctl enable --now certbot.timer`. Leave any existing renewal scheduler in place.

Recheck FutureByte using the same hostname, URL and expected response recorded earlier. Open the portfolio in a browser. Refresh each route, check photos and icons, download the résumé and test a contact submission. Retrieve your generated password privately with `sudo cat /etc/portfolio.env`. Copy only the value after `ADMIN_PASSWORD=` into your password manager. Never paste that output into chat, logs or a ticket. Check `/admin` over HTTPS and sign out.

## 6. Updates, persistence and rollback

For future releases, recreate and transfer the source archive. Repeat the extraction and exports in step 3. Run the following from the new source directory.

```bash
bash deployment/deploy.sh publish
```

The public root is `/var/www/portfolio/dist`, a stable symlink to `current/dist`. Nginx serves the Vite build, caches versioned assets and returns `index.html` for React routes. Express on `127.0.0.1:43127` serves `/api/`, `/uploads/`, `/portfolio.json` and `/resume.pdf`. Nginx overwrites forwarded headers, and [Express trusts the loopback proxy](https://expressjs.com/en/guide/behind-proxies/). No domain, public IP or secrets are needed in the frontend. The service starts the same entry point as `npm start` with systemd environment variables.

The first boot seeds public data from the release. Further edits, résumé changes, images and inbox messages are stored in `/var/lib/portfolio` independently of releases. Each restart signs out current admins. Local messages stay private on your original computer. Back up the production data and password file separately before upgrades. For a consistent backup, pause edits and submissions or take a volume snapshot. One option for a root-only archive is

```bash
sudo install -d -m 700 /var/backups/kavipriyan-portfolio
sudo tar -czf "/var/backups/kavipriyan-portfolio/backup-$(date -u +%Y%m%d-%H%M%S).tar.gz" -C / var/lib/portfolio etc/portfolio.env
```

Keep an encrypted off-instance backup. Monitor disk usage with `du -sh /var/www/portfolio/releases/*`. Releases remain on disk to protect rollback. Review older directories before manually retiring them. Keep the targets of both `current` and `previous`. Patch the private Node installation separately as new Node 24 security releases become available.

To switch back to the last working application release, run

```bash
bash deployment/deploy.sh rollback
```

Rollback keeps current content, uploads, credentials, TLS and the Nginx site. To troubleshoot, inspect only portfolio logs.

```bash
sudo journalctl -u kavipriyan-portfolio.service -n 80 --no-pager
sudo tail -n 60 /var/log/nginx/portfolio.error.log
curl -fsS http://127.0.0.1:43127/portfolio.json
```

For a first deployment with no previous release, disable only this site's known symlink if necessary. Verify the target before unlinking. Keep the certificate, data, site file and all other sites in place.

```bash
link=/etc/nginx/sites-enabled/zzzz-kavipriyan-portfolio.conf
if [ "$(readlink "$link")" = /etc/nginx/sites-available/kavipriyan-portfolio.conf ]; then
  sudo unlink "$link" && sudo nginx -t && sudo systemctl reload nginx
fi
```
