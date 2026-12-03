# GitHub beginner guide

Repository: https://github.com/skandamp-sudo/eidolon-vital-x. You already have write access.

**The golden rules**

1. Commit only your own work, signed in as yourself.
2. Never push straight to `main`. Use a branch and a pull request.
3. Never force-push. Never commit data, passwords or `.env` files.

## One-time setup

### Tools

| Tool | Get it | Needed for |
|---|---|---|
| Git | https://git-scm.com/downloads | everyone |
| GitHub Desktop (easiest) | https://desktop.github.com | everyone |
| Node.js 20 or newer | https://nodejs.org | UI work (Kavana) |
| Python 3.12 + uv | https://www.python.org/downloads/release/python-3120/ and https://docs.astral.sh/uv/getting-started/installation/ | ML and QA work (Jeevan, Namratha) |

### Your identity

Use your own name and **GitHub's private noreply email**. Find it at github.com → Settings → Emails → "Keep my email addresses private"; it looks like `12345+you@users.noreply.github.com`.

GitHub Desktop sets this for you when you sign in: File → Options (Windows) or GitHub Desktop → Settings (Mac) → Accounts → Sign in, then Git → choose your noreply email.

## Option A: GitHub Desktop (recommended)

1. **Clone:** File → Clone repository → URL → paste `https://github.com/skandamp-sudo/eidolon-vital-x` → choose a folder **outside** any other Git project (for example `Documents/eidolon-vital-x`) → Clone.
2. **Update:** Current branch `main` → "Fetch origin" → "Pull origin".
3. **Branch:** Current branch → New branch → use the name from your task file (for example `ml/guard-ranges`) → Create branch.
4. **Work:** Repository → Open in Visual Studio Code (or Show in Explorer / Finder). Create or edit only the files listed in your task.
5. **Check:** run the verification commands from your task in a terminal inside the project folder. They must pass.
6. **Commit:** in GitHub Desktop, look at the changed files on the left. **Untick anything that isn't yours.** Write a summary such as `feat(guard): plausible vital-sign ranges`, then click "Commit to `<your branch>`".
7. **Push:** click "Publish branch" (the first time), then "Push origin" afterwards.
8. **Pull request:** click "Create Pull Request". In the browser, write what you did and how you tested it, then click "Create pull request". Ask a teammate to review it.
9. **Changes requested?** Edit, commit and push again on the same branch; the pull request updates by itself.

## Option B: Browser only (small text or doc changes)

Use this for documentation edits, such as filling in your row of the phase table. Code with tests needs Option A, because you must run the tests.

1. Open the file on github.com → click the ✏️ (Edit) icon.
2. Make your change.
3. Click "Commit changes…" → choose **"Create a new branch for this commit and start a pull request"** → name it (for example `docs/kavana-phase1`) → Propose changes → Create pull request.

To add a new file in the browser: open the folder → Add file → Create new file. Type a path like `docs/qa/notes.md`; typing `/` creates folders.

## Before every push: checklist

- [ ] I am on **my own branch**, not `main`
- [ ] My task's verification commands pass on my machine
- [ ] Only my task's files are in the commit
- [ ] No `data/` files, `.env` files, passwords, tokens, `.csv` patient files or model files
- [ ] The commit author is me (GitHub Desktop shows your avatar next to the commit)

## Common problems

| Problem | Fix |
|---|---|
| "Push rejected" or "non-fast-forward" | Fetch origin → Pull origin, then push again. **Never** tick "force push". |
| Merge conflict | Ask the operator before resolving conflicts in files you don't own. |
| I committed a file by mistake (not pushed yet) | GitHub Desktop → History → right-click the commit → "Undo commit" |
| I pushed something secret | Tell the operator **immediately**. Don't try to hide it; the key must be revoked. |
| Tests fail on `main` before I changed anything | Report it to the operator; it isn't your fault. |
