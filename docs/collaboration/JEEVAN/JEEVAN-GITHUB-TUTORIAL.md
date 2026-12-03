# Jeevan · Submit your independent Phase 1 work

Package r4. The team lead has completed cleanup. Start on current main and submit only your assigned Phase 1 files.

## Start with a clean copy
1. Open [GitHub sign-in](https://github.com/login). Sign in with your own account and finish any two-factor prompt. Click your avatar and confirm **jeevan-stack**. Open the [official repository](https://github.com/skandamp-sudo/eidolon-vital-x); the owner shown above the file list must be **skandamp-sudo**.
2. In GitHub Desktop open **Settings** (Mac) or **File → Options** (Windows). Under **Accounts**, sign in as **jeevan-stack**. Under **Git**, choose your own name and an email linked to that account. Your GitHub-provided private email is available in [email settings](https://github.com/settings/emails).
3. Use **File → Clone repository → URL**, paste the official repository URL and choose a fresh folder outside your downloaded ZIP folder. Select **main → Fetch origin → Pull origin** if offered. A fresh clone keeps earlier edits in your other folders intact.
4. Select **Current Branch → New Branch**, enter `jeevan/phase1-implementation`, base it on **main**, then **Create Branch → Publish branch**. Confirm the branch label before each change. Browser alternative: open the repository branch selector on main, type the new name and choose **Create branch**. Choose one editing workflow per commit; if you commit on the website, fetch and pull that branch in Desktop before editing locally.



**Destination allowlist** (relative to the official repository root):

- `backend/src/vitalx/core/trend_features.py`
- `backend/tests/test_trend_features.py`

5. Read [your current Phase 1 starter, task and acceptance checks](https://github.com/skandamp-sudo/eidolon-vital-x/tree/b1c48155e6c63b8bc8baf4bba266c9592b8f6280/docs/collaboration/JEEVAN/PHASE-1). Unzip downloads outside the clone. In Finder/Explorer navigate from the clone root one directory name at a time. Create only missing folders listed in the destination paths. Edit existing assigned files in your editor; for a missing file copy just that individual starter into the destination. Save your work there.

Copy both Phase 1 starters into the two destination paths before editing. Compute each patient's features independently using its offsets. For each of the six vitals and each row, take the observed minimum and maximum over the current row and preceding eleven rows, clipped to this patient's start. For the delta, subtract the latest observation available by row t−6 from the latest by row t. Return NaN when either observation is unavailable or t−6 precedes this patient. Write the three columns in the specified order, return float32 and leave the input unchanged.

The current test suite can pass even when all outputs are NaN. First write a numerical check using heart rates 70, 80, 60, 90, 75, 85, 95. At row seven, require 60, 95 and 25. Run it before implementing and see it fail. Add checks for an entirely missing vital, a second patient's first row, an unchanged input, a value falling out of the 12-row window, and future changes leaving earlier results unchanged. Then implement and rerun. Keep these two files experimental. Leave the feature builder, feature version, training jobs, thresholds and active model untouched.

6. On the website, to edit an existing assigned file, open its exact path on `jeevan/phase1-implementation`, then use the **pencil → Edit → Preview changes → Commit changes**. For a missing destination choose **Add file → Create new file** at the repository root, type its entire path with slashes, and paste your completed file contents. GitHub creates the folders with the file. If the destination folder exists, open it and use **Add file → Upload files** to select individual completed source files. Check the destination and branch before clicking **Commit changes**. Keep this tutorial, ZIP and package folders out of your source upload. [Creating files and folders](https://docs.github.com/en/repositories/working-with-files/managing-files/creating-new-files)
7. Verify locally on your personal clone. Select **Repository → Open in Terminal** in Desktop. From the clone root, run these lines one at a time (no Git commands). If you used the browser editor, fetch and pull your correction branch first.

```sh
cd backend
uv sync --frozen
uv run pytest tests/test_trend_features.py -v
uv run pytest
uv run ruff check src tests
uv run mypy
```

8. Review **Changes**. For the implementation commit the only permitted paths are the destination allowlist above. Click every diff; check for unfinished TODOs, unrelated edits, private data and generated files. Use **`feat(ml): implement and test patient-local trend features`** as the Summary once it accurately describes your work. Click **Commit to jeevan/phase1-implementation → Push origin**. For browser commits use the same review and message in the commit dialog.
9. In Desktop select **Preview Pull Request → Create Pull Request**, or open [the comparison](https://github.com/skandamp-sudo/eidolon-vital-x/compare/main...jeevan/phase1-implementation?expand=1). Set **base = main**, **compare = jeevan/phase1-implementation**. In **Files changed** expect only your destination files. If main has moved and the files differ from the audit, ask the lead to review before proceeding.
10. Describe what you implemented, the commands you ran and actual results. Click **Create pull request** and request **skandamp-sudo** as reviewer. Leave merging to the lead. Use a new ordinary commit for later corrections; keep the existing history and timestamps.
11. Open **Commits** in your PR, click each short SHA, and check the author links to [@jeevan-stack](https://github.com/jeevan-stack). Copy the address containing `/commit/` and the full SHA. Send the lead the **implementation commit URL**, **PR URL** and test results. If GitHub displays a different author, flag it before review. [GitHub Desktop commit and push guide](https://docs.github.com/en/desktop/making-changes-in-a-branch/committing-and-reviewing-changes-to-your-project-in-github-desktop)
