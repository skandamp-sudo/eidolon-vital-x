# Kavana · Submit your independent Phase 1 work

Package r5. Edit your existing Phase 1 contribution on a fresh branch from current main. Your earlier upload is preserved in history.

## Start with a clean copy
1. Open [GitHub sign-in](https://github.com/login). Sign in with your own account and finish any two-factor prompt. Click your avatar and confirm **kavana305**. Open the [official repository](https://github.com/skandamp-sudo/eidolon-vital-x); the owner shown above the file list must be **skandamp-sudo**.
2. In GitHub Desktop open **Settings** (Mac) or **File → Options** (Windows). Under **Accounts**, sign in as **kavana305**. Under **Git**, choose your own name and an email linked to that account. Your GitHub-provided private email is available in [email settings](https://github.com/settings/emails).
3. Use **File → Clone repository → URL**, paste the official repository URL and choose a fresh folder outside your downloaded ZIP folder. Select **main → Fetch origin → Pull origin** if offered. A fresh clone keeps earlier edits in your other folders intact.
4. Select **Current Branch → New Branch**, enter `kavana/phase1-risk-display`, base it on **main**, then **Create Branch → Publish branch**. Confirm the branch label before each change. Browser alternative: open the repository branch selector on main, type the new name and choose **Create branch**. Choose one editing workflow per commit; if you commit on the website, fetch and pull that branch in Desktop before editing locally.



**Destination allowlist** (relative to the official repository root):

- `frontend/src/components/risk/RiskStatus.tsx`

5. Read [your current Phase 1 starter, task and acceptance checks](https://github.com/skandamp-sudo/eidolon-vital-x/tree/579c6afbdae756242536b7c2be382ff9fb05bb08/docs/collaboration/KAVANA/PHASE-1). Unzip downloads outside the clone. In Finder/Explorer navigate from the clone root one directory name at a time. Create only missing folders listed in the destination paths. Edit existing assigned files in your editor; for a missing file copy just that individual starter into the destination. Save your work there.

Your tracked RiskStatus.tsx exists at the correct destination. Edit that file in place. The original ZIP starter remains reference material. Finish all five numbered TODOs. Keep the existing risk, threshold and optional StabilityVerdict props. Use the supplied threshold; compare before rounding. Use the existing percentage formatter in frontend/src/lib/format.ts if suitable. Display two decimal places below 10% and one from 10% upward.

The selected-hour assessment below the Patient signal atlas retains those three inputs. The team lead owns the atlas and Monitor integration. The existing tokens in frontend/src/index.css include text-alert/bg-alert-wash, text-amber-ink/bg-amber-wash and text-ink-muted/bg-sunken. Use them for elevated, unavailable/unstable and below-threshold states. Use a readable token for the disclaimer too. Provide visible wording, role="status", a descriptive accessible label, the threshold and the research-use line. Show the extra verification message when requested.

In your own development clone, preview with threshold 0.0166. Check null → unavailable; 0.03 → elevated; 0.005 → below threshold; 0.005 with verification_recommended → extra warning; 0.03 with risk_unavailable → unavailable. Also check equality → elevated. For this preview only, run `npm run dev` from frontend in your own clone on your own machine. Toggle both themes and check the status is understandable without color. For a temporary preview, render the component in your local Overview, then remove only your preview edit before committing. The team lead owns Monitor wiring. Leave the live demo alone.

6. On the website, to edit an existing assigned file, open its exact path on `kavana/phase1-risk-display`, then use the **pencil → Edit → Preview changes → Commit changes**. For a missing destination choose **Add file → Create new file** at the repository root, type its entire path with slashes, and paste your completed file contents. GitHub creates the folders with the file. If the destination folder exists, open it and use **Add file → Upload files** to select individual completed source files. Check the destination and branch before clicking **Commit changes**. Keep this tutorial, ZIP and package folders out of your source upload. [Creating files and folders](https://docs.github.com/en/repositories/working-with-files/managing-files/creating-new-files)
7. Verify locally on your personal clone. Select **Repository → Open in Terminal** in Desktop. From the clone root, run these lines one at a time (no Git commands). If you used the browser editor, fetch and pull your correction branch first.

```sh
cd frontend
npm ci
npm run build
npm run lint
```

8. Review **Changes**. For the implementation commit the only permitted paths are the destination allowlist above. Click every diff; check for unfinished TODOs, unrelated edits, private data and generated files. Use **`feat(ui): complete accessible risk status display`** as the Summary once it accurately describes your work. Click **Commit to kavana/phase1-risk-display → Push origin**. For browser commits use the same review and message in the commit dialog.
9. In Desktop select **Preview Pull Request → Create Pull Request**, or open [the comparison](https://github.com/skandamp-sudo/eidolon-vital-x/compare/main...kavana/phase1-risk-display?expand=1). Set **base = main**, **compare = kavana/phase1-risk-display**. In **Files changed** expect only your destination files. If main has moved and the files differ from the audit, ask the lead to review before proceeding.
10. Describe what you implemented, the commands you ran and actual results. Click **Create pull request** and request **skandamp-sudo** as reviewer. Leave merging to the lead. Use a new ordinary commit for later corrections; keep the existing history and timestamps.
11. Open **Commits** in your PR, click each short SHA, and check the author links to [@kavana305](https://github.com/kavana305). Copy the address containing `/commit/` and the full SHA. Send the lead the **implementation commit URL**, **PR URL** and test results. If GitHub displays a different author, flag it before review. [GitHub Desktop commit and push guide](https://docs.github.com/en/desktop/making-changes-in-a-branch/committing-and-reviewing-changes-to-your-project-in-github-desktop)
