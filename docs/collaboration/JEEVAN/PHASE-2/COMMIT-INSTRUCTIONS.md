<!-- package JEEVAN revision r3, source commit 9b00e843d040521602f05fa5cf7828f9d5da4980 -->
# Commit instructions · Jeevan · Official Phase 2

> **Do not start or commit this yet.** Official Phase 2 has not opened. The team lead will announce when it does. Committing early breaks the competition rules.

You commit from **your own** GitHub account, **@jeevan-stack**. Nobody else may commit your work for you.

## The 11 steps

1. **ZIP:** use `VITAL-X-JEEVAN.zip`, revision r3, from the team Google Drive. Unzip it outside the repository folder.
2. **Phase folder:** open `PHASE-2/`.
3. **Starter files:** complete these here before uploading:
   - `utility.py` → folder `backend/src/vitalx/evidence/`
   - `test_utility.py` → folder `backend/tests/`
4. **Do not upload:** this folder's `.md` instructions, the ZIP, the whole repository, `.env`, datasets, models, `node_modules`, `.venv`.
5. **Repository:** https://github.com/skandamp-sudo/eidolon-vital-x
6. **Branch:** `jeevan/phase2-utility-bootstrap` (create it from `main`).
7. **Destination folder:** exactly the folder in step 3. Check spelling and capital letters.
8. **Upload:** see "In the browser" or "In GitHub Desktop" below.
9. **Commit message:** `feat(evidence): add official challenge utility score and patient bootstrap CIs`
10. **Check the username:** open the commit on GitHub. The author must be **jeevan-stack**, not anyone else.
11. **Send the link:** copy the commit URL (it looks like `https://github.com/skandamp-sudo/eidolon-vital-x/commit/…`) and send it to the team lead. Then open a pull request into `main`.

## In the browser

1. Open https://github.com/skandamp-sudo/eidolon-vital-x, click the branch menu (shows `main`), type `jeevan/phase2-utility-bootstrap`, choose **Create branch**.
2. Navigate into the destination folder. If it doesn't exist, click **Add file → Create new file** and type the full path, for example `backend/src/vitalx/evidence/utility.py`, then paste your file's contents.
3. Otherwise click **Add file → Upload files** and drop only your completed file(s).
4. Commit message: `feat(evidence): add official challenge utility score and patient bootstrap CIs`. Choose **Commit directly to the `jeevan/phase2-utility-bootstrap` branch**. Click **Commit changes**.
5. Click **Compare & pull request** → base `main` → **Create pull request**.

## In GitHub Desktop

1. **Current branch → New branch** → `jeevan/phase2-utility-bootstrap` based on `main`.
2. Copy your completed file(s) into the destination folder(s) inside your cloned repository.
3. The left panel must list **only** your file(s). Untick anything else.
4. Summary: `feat(evidence): add official challenge utility score and patient bootstrap CIs` → **Commit to jeevan/phase2-utility-bootstrap** → **Publish branch** → **Create Pull Request**.

## Never

- force push, delete branches you didn't create, or change repository settings
- commit for another member, or let someone commit for you
- upload outside the destination folder, or create a folder named after yourself or the package
