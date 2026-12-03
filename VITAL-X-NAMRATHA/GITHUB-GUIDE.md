# GitHub guide for Namratha G R (@namrathagr2005)

This guide uses your Phase 1 task as the example. For later phases, replace the folder, file names, branch and commit message with the ones in that phase's `TASK.md`.

> **Do not create a new repository.** All work goes into the team repository: https://github.com/skandamp-sudo/eidolon-vital-x

## 1. Accept the collaborator invitation

1. Open your email or https://github.com/notifications and find the invitation to **skandamp-sudo/eidolon-vital-x**.
2. Click **Accept invitation**. (If you can't find it, open https://github.com/skandamp-sudo/eidolon-vital-x/invitations while signed in.)
3. You now have write access. You do **not** need any password or token from anyone else.

## 2. Sign in with your own account

- Browser: go to https://github.com and check that the avatar at the top right is **namrathagr2005**.
- GitHub Desktop: File → Options → Accounts (Windows) or GitHub Desktop → Settings → Accounts (Mac) → **Sign in to GitHub.com** as **namrathagr2005**.
- In GitHub Desktop → Options/Settings → **Git**, choose your **GitHub noreply email** (it looks like `12345+namrathagr2005@users.noreply.github.com`). This keeps your personal email private.

## 3. Open the team repository

- Browser: open https://github.com/skandamp-sudo/eidolon-vital-x
- GitHub Desktop: File → **Clone repository** → URL tab → paste `https://github.com/skandamp-sudo/eidolon-vital-x` → choose a folder such as `Documents/eidolon-vital-x` → **Clone**.

## 4. Download your starter package

1. Open the team Google Drive folder shared by the team lead.
2. Download `VITAL-X-NAMRATHA.zip` and unzip it anywhere on your computer (**not** inside the cloned repository).
3. Open `PHASE-1/TASK.md` and read it fully before starting.

## 5. Complete your implementation

1. In GitHub Desktop, make sure **Current branch** is `main`, then click **Fetch origin** → **Pull origin** to get the latest code.
2. Create your branch: **Current branch → New branch** → name it `namratha/phase1-api-validation-tests` → **Create branch**.
3. Copy the starter file(s) from `PHASE-1/` into the repository folder `backend/tests/qa/` (create folders if needed).
4. Open the repository in VS Code (**Repository → Open in Visual Studio Code**) and complete every `TODO`.
5. Run the verification commands from `TASK.md`. **They must pass before you commit.**

## 6. Check you are in the correct folder

In VS Code's terminal, run:

```bash
git rev-parse --show-toplevel
```

It must print the path of your `eidolon-vital-x` folder. If it prints anything else (for example your home folder), stop and ask the team lead.

## 7. Add your files: two ways

### Option A: GitHub Desktop (recommended, needed when there are tests to run)

Your copied and edited files appear in GitHub Desktop's **Changes** tab automatically.

### Option B: Browser only

Use this when you cannot run the project locally, and only after the team lead agrees, because the tests won't have been run.

1. Open https://github.com/skandamp-sudo/eidolon-vital-x and switch the branch selector to **main**.
2. Navigate to the folder `backend/tests/qa`. If it doesn't exist yet, go to its parent folder.
3. Click **Add file → Create new file**. In the name box, type the file name (typing `/` creates a folder), for example `test_api_validation.py`.
4. Paste your **completed** code into the editor.

## 8. Review your changes

- GitHub Desktop: in **Changes**, click each file and read the diff. **Untick any file that is not listed in your `TASK.md`.**
- Browser: read the **Preview** tab before committing.
- Make sure there are no passwords, tokens, `.env` files, patient data or files from `data/`.

## 9. Commit through the branch workflow

### GitHub Desktop

1. Summary: `test(qa): add API and schema input-validation tests`
2. Click **Commit to namratha/phase1-api-validation-tests**.
3. Click **Publish branch** (first time) or **Push origin**. This uploads your commit.
4. Click **Create Pull Request**. In the browser that opens, describe what you did and how you tested it, then click **Create pull request**.

### Browser

1. Click **Commit changes…**
2. Commit message: `test(qa): add API and schema input-validation tests`
3. Choose **"Create a new branch for this commit and start a pull request"** and name it `namratha/phase1-api-validation-tests`.
4. Click **Propose changes**, then **Create pull request**.

> **A browser commit is already saved on GitHub.** There is no separate "push" step in the browser.

To add more files to the same pull request in the browser, switch the branch selector to `namratha/phase1-api-validation-tests` first, then repeat steps 7–9.

## 10. Verify your username is on the commit

1. Open your pull request → **Commits** tab.
2. Each commit must show **your avatar and `namrathagr2005`**. If it shows another name or "unknown", stop and tell the team lead; do not try to fix it by force-pushing.

## 11. Send the commit URL to the team lead

1. On the **Commits** tab, click the commit's short SHA (for example `a1b2c3d`).
2. Copy the browser address. It looks like `https://github.com/skandamp-sudo/eidolon-vital-x/commit/a1b2c3d…` or `https://github.com/skandamp-sudo/eidolon-vital-x/pull/12/commits/a1b2c3d…`.
3. Send the link and your pull request link to the team lead.

## If something goes wrong

| Problem | What to do |
|---|---|
| "Push rejected" | Fetch origin → Pull origin → Push again. **Never force-push.** |
| Merge conflict | Stop and ask the team lead. |
| Committed a wrong file (not pushed yet) | GitHub Desktop → History → right-click the commit → Undo commit |
| Pushed a secret by accident | Tell the team lead **immediately** so it can be revoked. |
| Tests fail before you changed anything | Tell the team lead; it isn't your fault. |
