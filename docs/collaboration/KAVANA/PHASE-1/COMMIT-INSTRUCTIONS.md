<!-- package KAVANA revision r5, source commit 579c6afbdae756242536b7c2be382ff9fb05bb08 -->
# Commit instructions · Kavana · Official Phase 1

> **This is the current official phase.** Do this work now.

You commit from **your own** GitHub account, **@kavana305**. Nobody else may commit your work for you.

## The 11 steps

1. **ZIP:** use `VITAL-X-KAVANA.zip`, revision r5, from the team Google Drive. Unzip it outside the repository folder.
2. **Phase folder:** open `PHASE-1/`.
3. **Existing file:** edit this tracked file on your branch:
   - `RiskStatus.tsx` → folder `frontend/src/components/risk/`
4. **Do not upload:** this folder's `.md` instructions, the ZIP, the whole repository, `.env`, datasets, models, `node_modules`, `.venv`.
5. **Repository:** https://github.com/skandamp-sudo/eidolon-vital-x
6. **Branch:** `kavana/phase1-risk-display` (create it from `main`).
7. **Destination folder:** exactly the folder in step 3. Check spelling and capital letters.
8. **Upload:** see "In the browser" or "In GitHub Desktop" below.
9. **Commit message:** `feat(ui): complete accessible risk status display`
10. **Check the username:** open the commit on GitHub. The author must be **kavana305**, not anyone else.
11. **Send the link:** copy the commit URL (it looks like `https://github.com/skandamp-sudo/eidolon-vital-x/commit/…`) and send it to the team lead. Then open a pull request into `main`.

## In the browser

1. Open https://github.com/skandamp-sudo/eidolon-vital-x, click the branch menu (shows `main`), type `kavana/phase1-risk-display`, choose **Create branch**.
2. Open the existing `frontend/src/components/risk/RiskStatus.tsx` and click the pencil.
3. Edit and preview the changes to that file.
4. Commit message: `feat(ui): complete accessible risk status display`. Choose **Commit directly to the `kavana/phase1-risk-display` branch**. Click **Commit changes**.
5. Click **Compare & pull request** → base `main` → **Create pull request**.

## In GitHub Desktop

1. **Current branch → New branch** → `kavana/phase1-risk-display` based on `main`.
2. Open the existing file in your cloned repository, implement the display states and save it.
3. The left panel must list **only** your file(s). Untick anything else.
4. Summary: `feat(ui): complete accessible risk status display` → **Commit to kavana/phase1-risk-display** → **Publish branch** → **Create Pull Request**.

## Never

- force push, delete branches you didn't create, or change repository settings
- commit for another member, or let someone commit for you
- upload outside the destination folder, or create a folder named after yourself or the package
