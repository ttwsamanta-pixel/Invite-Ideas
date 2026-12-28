# Hostinger Cloud Hosting

Import the GitHub repository as one Node.js Web App. The repository entry point
serves the API and Next.js in one process on the port assigned by Hostinger.

| Build setting | Value |
| --- | --- |
| Branch | `hostinger-production` |
| Framework preset | Other |
| Runtime and version | Node.js 24.x |
| Root directory | `./` |
| Package manager | npm |
| Build command | None |
| Output directory | Leave blank |
| Entry file | `server.cjs` |

The deployment workflow creates the branch after checks pass on `main`.
Enable **Auto-deployment** in Hostinger for that branch. The workflow publishes
the checked commit and Hostinger builds and starts it through its Git integration.

Set these values in Hostinger before the first build.

- `INVITEIDEAS_HOSTINGER_BUILD=1` runs the production build, database migrations
  and catalog seed from npm's postinstall hook. The install step must run npm
  lifecycle scripts and include dev dependencies.
- `DATABASE_URL` points to the production MySQL database.
- `APP_ORIGIN` is the exact public HTTPS origin, initially the temporary Hostinger
  URL if testing there, then `https://www.inviteideas.online`. Redeploy when it changes.
- `JWT_SECRET` is a stable random secret with at least 32 characters.
- `STORAGE_DIR` is an absolute writable directory that persists outside releases.
- `ADMIN_EMAIL` and `ADMIN_PASSWORD` bootstrap the first admin. Use a password of
  at least 16 characters and remove the bootstrap password after verifying sign-in.
- `SUPPORT_EMAIL` is the customer support address.

Let Hostinger supply `PORT`. Leave `API_PORT` and `API_ORIGIN` unset.
The shared listener sends requests under `/api` directly to NestJS.
Next.js server-side requests use `APP_ORIGIN` to reach that API.
Use the remaining settings in `.env.example` when configuring email, Google
sign-in and Razorpay. Remove unused blank rows in hPanel.

The build applies committed database migrations and seeds the catalog before
startup. Keep database backups and use backward-compatible migrations because
the previous release can still serve traffic while the new build runs.

Verify the catalog, `/api/health`, and admin sign-in on Hostinger. Once
Cloudflare is active and the custom domain has HTTPS, enable the root-to-www
redirect and verify an invitation URL retains its path.
