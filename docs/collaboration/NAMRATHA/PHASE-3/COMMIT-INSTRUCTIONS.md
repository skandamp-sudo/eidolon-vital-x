<!-- package NAMRATHA revision r4, source commit 6eb86f940fb7c59d3be93de17f1fb2fbffd5a7fd -->
# Commit instructions · Namratha · Official Phase 3

> **Do not start or commit this yet.** Official Phase 3 has not opened. The team lead will announce when it does. Committing early breaks the competition rules.

You commit from **your own** GitHub account, **@namrathagr2005**. Nobody else may commit your work for you.

## The 11 steps

1. **ZIP:** use `VITAL-X-NAMRATHA.zip`, revision r4, from the team Google Drive. Unzip it outside the repository folder.
2. **Phase folder:** open `PHASE-3/`.
3. **Starter files:** complete these here before uploading:
   - `test_security_regression.py` → folder `backend/tests/qa/`
   - `SECURITY_REVIEW.md` → folder `docs/qa/`
4. **Do not upload:** this folder's `.md` instructions, the ZIP, the whole repository, `.env`, datasets, models, `node_modules`, `.venv`.
5. **Repository:** https://github.com/skandamp-sudo/eidolon-vital-x
6. **Branch:** `namratha/phase3-security-regression` (create it from `main`).
7. **Destination folder:** exactly the folder in step 3. Check spelling and capital letters.
8. **Upload:** see "In the browser" or "In GitHub Desktop" below.
9. **Commit message:** `test(qa): add security regression suite`
10. **Check the username:** open the commit on GitHub. The author must be **namrathagr2005**, not anyone else.
11. **Send the link:** copy the commit URL (it looks like `https://github.com/skandamp-sudo/eidolon-vital-x/commit/…`) and send it to the team lead. Then open a pull request into `main`.

## In the browser

1. Open https://github.com/skandamp-sudo/eidolon-vital-x, click the branch menu (shows `main`), type `namratha/phase3-security-regression`, choose **Create branch**.
2. Navigate into the destination folder. If it doesn't exist, click **Add file → Create new file** and type the full path, for example `backend/tests/qa/test_security_regression.py`, then paste your file's contents.
3. Otherwise click **Add file → Upload files** and drop only your completed file(s).
4. Commit message: `test(qa): add security regression suite`. Choose **Commit directly to the `namratha/phase3-security-regression` branch**. Click **Commit changes**.
5. Click **Compare & pull request** → base `main` → **Create pull request**.

## In GitHub Desktop

1. **Current branch → New branch** → `namratha/phase3-security-regression` based on `main`.
2. Copy your completed file(s) into the destination folder(s) inside your cloned repository.
3. The left panel must list **only** your file(s). Untick anything else.
4. Summary: `test(qa): add security regression suite` → **Commit to namratha/phase3-security-regression** → **Publish branch** → **Create Pull Request**.

## Never

- force push, delete branches you didn't create, or change repository settings
- commit for another member, or let someone commit for you
- upload outside the destination folder, or create a folder named after yourself or the package
