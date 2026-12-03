<!-- package JEEVAN revision r3, source commit 9b00e843d040521602f05fa5cf7828f9d5da4980 -->
# Commit instructions · Jeevan · Official Phase 1

> **This is the current official phase.** Do this work now.

You commit from **your own** GitHub account, **@jeevan-stack**. Nobody else may commit your work for you.

## The 11 steps

1. **ZIP:** use `VITAL-X-JEEVAN.zip`, revision r3, from the team Google Drive. Unzip it outside the repository folder.
2. **Phase folder:** open `PHASE-1/`.
3. **Starter files:** complete these here before uploading:
   - `trend_features.py` → folder `backend/src/vitalx/core/`
   - `test_trend_features.py` → folder `backend/tests/`
4. **Do not upload:** this folder's `.md` instructions, the ZIP, the whole repository, `.env`, datasets, models, `node_modules`, `.venv`.
5. **Repository:** https://github.com/skandamp-sudo/eidolon-vital-x
6. **Branch:** `jeevan/phase1-trend-features` (create it from `main`).
7. **Destination folder:** exactly the folder in step 3. Check spelling and capital letters.
8. **Upload:** see "In the browser" or "In GitHub Desktop" below.
9. **Commit message:** `feat(ml): add causal 12h min/max and 6h delta trend features`
10. **Check the username:** open the commit on GitHub. The author must be **jeevan-stack**, not anyone else.
11. **Send the link:** copy the commit URL (it looks like `https://github.com/skandamp-sudo/eidolon-vital-x/commit/…`) and send it to the team lead. Then open a pull request into `main`.

## In the browser

1. Open https://github.com/skandamp-sudo/eidolon-vital-x, click the branch menu (shows `main`), type `jeevan/phase1-trend-features`, choose **Create branch**.
2. Navigate into the destination folder. If it doesn't exist, click **Add file → Create new file** and type the full path, for example `backend/src/vitalx/core/trend_features.py`, then paste your file's contents.
3. Otherwise click **Add file → Upload files** and drop only your completed file(s).
4. Commit message: `feat(ml): add causal 12h min/max and 6h delta trend features`. Choose **Commit directly to the `jeevan/phase1-trend-features` branch**. Click **Commit changes**.
5. Click **Compare & pull request** → base `main` → **Create pull request**.

## In GitHub Desktop

1. **Current branch → New branch** → `jeevan/phase1-trend-features` based on `main`.
2. Copy your completed file(s) into the destination folder(s) inside your cloned repository.
3. The left panel must list **only** your file(s). Untick anything else.
4. Summary: `feat(ml): add causal 12h min/max and 6h delta trend features` → **Commit to jeevan/phase1-trend-features** → **Publish branch** → **Create Pull Request**.

## Never

- force push, delete branches you didn't create, or change repository settings
- commit for another member, or let someone commit for you
- upload outside the destination folder, or create a folder named after yourself or the package
