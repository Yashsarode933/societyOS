# Vercel Deployment Secrets Checklist

## Required GitHub Repository Secrets

Add these three secrets to **Settings → Secrets and variables → Actions** in your GitHub repo:

| Secret | Description | Example Value | Where to get it |
|--------|-------------|---------------|-----------------|
| `VERCEL_TOKEN` | Vercel personal access token | `vc_xxxxxxxxxxxx` | Vercel Settings → Personal Access Tokens → Create new token (scopes: `read:projects`, `write:projects`, `read:deployments`, `write:deployments`) |
| `VERCEL_ORG_ID` | Vercel organization ID | `your-org-id` | Vercel Dashboard → Organization Settings → ID in URL (`/org/your-org-id`) |
| `VERCEL_PROJECT_ID` | Vercel project ID for the web app | `your-project-id` | Vercel Dashboard → Project → Project Settings → ID in URL (`/project/your-project-id`) |

## How to add secrets to GitHub

1. Go to `https://github.com/Yashsarode933/societyOS/settings/secrets/actions`
2. Click **New repository secret**
3. Enter the secret name exactly as shown above
4. Paste the value (do not wrap in quotes)
5. Click **Add secret**
6. Repeat for all three secrets

## After adding secrets

1. Push this file to main (already done)
2. Trigger a new deploy by pushing to `main` or manually triggering the workflow
3. The `Validate required secrets` step will now pass
4. The deploy step will run `vercel-action@v25` with `--prod` flag

## What this PR does

- Documents the exact secrets needed for Vercel deployment
- Provides the exact URLs where to find each value
- Shows the GitHub UI path to add them
- Prevents future "missing secrets" errors by keeping documentation in the repo

## Related files

- Deploy workflow: `.github/workflows/deploy-frontend.yml`
- Vercel project: `apps/web/vercel.json` (if exists) or `vercel.json` at repo root
- Production URL: `https://societyos.vercel.app` (based on project name)

## Next steps

1. Add the three secrets to GitHub Actions
2. Run a test deployment
3. Verify the web app is live at `https://societyos.vercel.app`
4. (Optional) Update `README.md` production URL if needed

---

*Created by Claude Code — run `/steward` to monitor this PR after you add the secrets*