# Kavipriyan R | Portfolio

The React site includes Home, About, Live Projects and a password-protected editor at `/admin`. The Node server saves edits so visitors can see them on the same site when they load or revisit the page.

## Local setup

1. Use Node.js 24 and run `npm ci`.
2. Set `ADMIN_PASSWORD` in `.env.local` in the project root. Localhost accepts passwords of at least 8 characters. For a hosted site, use a unique random password of at least 16 characters. Keep this file private. Never prefix the password variable with `VITE_`.
3. Run `npm run dev` and open `/admin` on the local address printed by Vite.
4. Sign in using the value after `ADMIN_PASSWORD=`. Restart the server after changing the password. Sessions expire after eight hours or when the server restarts.

## Publish content

- Choose **Add project** or **Edit**. Enter the title, description, comma-separated technologies and website URL. Mark projects that require a login. New projects appear first on `/projects`.
- Upload a JPG, PNG or WebP up to 5 MB and 24 megapixels. To keep the current image when editing, leave the file picker empty.
- Use **Delete** to remove a project and its uploaded image after confirmation.
- Select a readable, unencrypted PDF up to 5 MB and choose **Publish résumé**. This replaces the public PDF. **View Résumé** appears on `/about` after the first upload.
- Check the public pages, then sign out. Published text, links, images and the résumé are public.

## Contact

Both Get in Touch buttons open `/contact`. In Admin, use **Contact links** to publish the WhatsApp number with its country code, GitHub and LinkedIn profile URLs, and contact email. Blank entries stay disabled. Publishing a PDF updates the About link and the Contact download.

Form submissions go to **Contact inbox** in Admin. Open it or select **Refresh** to see messages. The inbox stores up to 1,000 messages. Delete old messages when needed. The server keeps `portfolio-inbox.local` in the project root by default or inside the configured external storage directory. Keep the inbox private and outside public and static hosting directories. The form requires the Node server and does not send email notifications.

## AWS EC2 deployment

See the [portfolio deployment guide](deployment/README.md) for the dedicated Nginx site, Node service, persistent data, HTTPS and rollback.

## Hosting and backups

Run `npm run build` followed by `npm start` from the project root. By default the site runs at http://127.0.0.1:3000. A static copy of `dist` can show a snapshot of the portfolio. Saving changes requires the Node server.

For a hosted site, run one Node instance with HTTPS, set `ADMIN_PASSWORD` in the hosting environment and mount a writable persistent directory using `PORTFOLIO_DIR`. Configure `HOST` and `PORT` as required by the host. If using a reverse proxy, preserve the public Host header. Open the hosted site's `/admin` to edit that instance. Local edits do not sync to another server.

The default content directory is `public`. An empty external directory starts with the project's `public/portfolio.json`. Back up or migrate `portfolio.json`, `uploads/` and `resume.pdf` together, including any uploaded files before switching directories. Keep the content directory separate from `dist`, which is rebuilt on each build.

## Checks

Run `npm test`, `npm run lint` and `npm run build`. The integration test writes to a temporary directory.
