# ORBITAL · synthetic cloud demonstration

[Open the live judge console](https://eidolon-vital-x.vercel.app/). Enter the privately issued judge pass, then choose **Open live console**. Visitors can play the labeled synthetic recording before signing in. Operators can recover the pass from their local `artifacts/orbital-access/judge-pass.txt`.

## Hosted deployment on 3 December 2026

| Component | Verified deployment |
|---|---|
| Vercel production | `dpl_7hefMXXwnFPKT51JXcn8y1kjeE7Z` |
| Railway production | `elegant-creativity / vital-x-backend`, deployment `8699713d-33d6-4a59-879a-af15b969447a` |
| Backend readiness | [HTTPS readiness endpoint](https://vital-x-backend-production.up.railway.app/readyz) |
| Recording-only fallback | Vercel deployment `dpl_CxzbuZePpeY5e32xWDGxut2bx2dR` |

The restricted Linux service verified the pinned files on its dedicated private volume. A private scoring check reproduced the signature before the origin was enabled. Anonymous requests to the public relay and backend model route returned HTTP 401. The production homepage returned HTTP 200 with CSP and HSTS. Railway confirmed the transfer SSH key was revoked. The operator removed both local key files and revoked the Vercel CLI's temporary testing credential.

## Hosting account and cost checks

The deployment used Vercel Hobby and the existing Railway Trial project. The Railway dashboard showed about $4.30 of trial credit and nine days remaining at provisioning. The CLI later reported $0.7025 of workspace-wide usage for the current billing period. That figure includes other activity. A post-startup Railway sample measured 167 MB and 0.0018 vCPU against service limits of 1,024 MB and two vCPUs. Future availability depends on the remaining trial allowance. [Railway account usage](https://railway.com/account/usage)

## Reproduce the four-file recording deployment

Create an empty staging folder. Copy [recorded.html](design/synapse/recorded.html) there as **index.html**, along with [recorded.css](design/synapse/recorded.css), [investigation.webm](design/synapse/investigation.webm) and the static [vercel.json](design/orbital/vercel.json). The explicit homepage rewrite maps the production root to the HTML file. Run `vercel deploy --dry --project eidolon-vital-x --scope skandamp-sudos-projects` from the staging folder and verify exactly four files before publishing. The production video SHA-256 is `15a12778444900d9c4c0e85e0c237bd82ba9cfb3905cdb7b2a25813804a9021e`.

Use the four-file package when the operator needs to restore recording-only mode.

## Service boundary

The production build on this branch starts at the judge-pass screen. One browser-memory pass authorizes one judge's interactions and is cleared on reload. The prerecorded clip is available without a pass. The Vercel function checks the judge credential, validates the route, sizes the body and forwards only selected headers to one configured HTTPS origin. FastAPI independently requires the pass and a separate server credential. Public health paths return a status only. Browser origins have no CORS exemption. Each judge is limited to 120 authorized requests per minute. One process admits at most 12 active API requests and two concurrent model jobs. Client disconnects and request timeouts preserve occupied model slots until work finishes.

The cloud router accepts only SYN-001 and SYN-002, ICU hours 1–48, the frozen operating policy, and at most 36 scenarios per request. It registers no history, upload, training, file-serving or documentation endpoint. Synthetic observations are generated deterministically in memory. Study and dataset summaries come exclusively from the reviewed aggregate snapshot under `backend/cloud/`. The snapshot contains existing model-level metrics and cohort counts. Its SHA-256 is checked at startup. The browser also compares evaluated metrics, model digests and the protocol against the existing joint report.

Both platforms need the same **server-only** variables:

- `VITALX_RELAY_SECRET` — independently generated random 32-byte value, encoded with unpadded base64url.
- `VITALX_JUDGE_SHA256` — comma-separated lowercase SHA-256 digests of 1–16 individual passes, each generated independently in the same format. Hash the ASCII pass itself. Distribute the raw pass privately to its judge. Store the service credential in the provider secret stores. Rotate or revoke by changing the configured values and redeploying.

## Railway · vital-x-backend

1. Create or select the service in the confirmed workspace, using this repository's **codex/orbital** branch, service root **backend**, one replica and the **Railpack** builder. Include [Procfile](../backend/Procfile) so Railpack detects the Python web entry point. Use the build/start and readiness values in [railway.toml](../backend/railway.toml). Check effective settings in deployment details. Where Railway requires dashboard configuration for a new service, enter the same values there. Keep public networking disabled during private verification. [Railpack Python](https://railpack.com/languages/python/) · [Railway configuration](https://docs.railway.com/config-as-code/reference)
2. Choose a CPU limit within the existing allowance, initially up to one vCPU and 512 MiB RAM if available. A local macOS process exercising the two cases and full sweep peaked at approximately 153 MiB. The hosted Linux measurement is listed above. Configure `VITALX_ACTIVE_MODEL=hgb-fa94417d2666aacf`, `VITALX_PRIVATE_MODELS_DIR=/private-models` and `VITALX_DATA_DIR=/synthetic-only` (empty). The start command sets the numeric thread counts to one. It uses the restricted `vitalx.api.cloud:app` entry point.
3. Attach a private volume at **/private-models**. Put exactly the three files listed below in the directory named **hgb-fa94417d2666aacf** on that volume. In the authenticated volume browser, verify the workspace, service and volume before selecting individual files from the operator checkout. If using the CLI, the upload form is `railway volume files --volume <volume-id> upload <one-local-file> /hgb-fa94417d2666aacf/<filename>`. This path is relative to the volume root. Inspect completion for each upload. [Authenticated volume commands](https://docs.railway.com/cli/volume)
4. The service snapshots the allowlisted bytes in a private process directory, checks each size and frozen digest before deserialization, and requires the original scikit-learn version and calibrated model. An unavailable or mismatched artifact fails startup. Probe **/readyz** and **/healthz** inside Railway after startup. Verify credential rejection and synthetic predictions internally before enabling an HTTPS origin for the protected relay.

| Private file | Bytes | Required SHA-256 |
|---|---:|---|
| model.joblib | 819307 | 0977b94c2640f3d8a8f5ff9e3aff93caa4c3d8b710a4951634314af8f504aea8 |
| metadata.json | 819 | 4af1b81f3165a07c9a719c7ed91ba01543532157c7cc565b797ff195d4257ab1 |
| policy.json | 634 | 7feb32d0ba6da5b9716dfa9bcc0e87e431394b68f9b1a1a34a3525425f7c1ab3 |

The model is a project-generated joblib serialization of the calibrated scikit-learn HGB. The lock includes CPython 3.12 Linux x86-64 wheels for the native scientific dependencies. Local verification ran on Intel macOS. The upstream data page lists CC BY 4.0 and the project's acquisition record identifies ODbL in the distributed license. Keep the study attribution with the demo. No standalone model redistribution license was found. Only private serving of the approved project artifact is in scope. [PhysioNet dataset and citation](https://physionet.org/content/challenge-2019/1.0.0/) · [Project source and license notes](DATASET.md)

## Vercel · eidolon-vital-x

Select the same branch in the official repository. Set root **frontend**, build **npm run build**, output **dist** and enable source files outside the root directory for the already committed aggregate and video imports. Use the two server secrets above and set the server-only `VITALX_RAILWAY_ORIGIN` to the exact HTTPS `*.up.railway.app` origin with no trailing slash. API calls use same-origin **/api/relay**. The production client contains no backend hostname or provider credential. The existing main checkout and its local proxy remain independent.

Inspect deployment protection on the actual account. Vercel announced free All Deployments protection across plans in September 2026. Verify that the setting covers the intended domain and that judges can sign in before enabling it as an additional layer. The application pass and direct backend checks remain required. [Vercel announcement](https://vercel.com/changelog/protect-production-deployments-for-free-on-every-plan)

## Acceptance and recovery

On the actual deployment, check HTTPS, CSP, rejected anonymous access to relay and backend, disabled interactive API docs and absence of historical patients. Confirm that evidence loads only for the expected frozen report. Compare local reference values below using real responses. Verify anatomy, replay time, integrity inspection, three pinned scores, Judge Experience, retry after API failure, both themes and a mobile viewport. Record the two actual domains, deployment identifiers, CPU/memory usage and remaining allowance before distributing the link.

| SYN-002, hour 48 | Hosted model result |
|---|---|
| Recorded risk and threshold | 3.707% and 1.663586% |
| Temperature ×0.85 from hour 43 | 1.113%, verification recommended |
| Heart rate and respiration ×0.85 from hour 43 | 3.388% and 2.285%, both stable under their respective fault |
| Full 36-scenario sweep | 1.113%–4.259%, verification recommended |

A fresh Chrome session exercised the production alias through the Vercel relay and Railway. It verified both synthetic patient choices in Monitor, training-fold inspection in Core, interactive anatomy, Guard inspector, 36-scenario Lab sweep, three pinned results, Evidence utility display and the guided signature experiment. A browser-intercepted relay failure exercised the retry control without interrupting the service. Both themes passed a 375-pixel viewport check. The signed-in relay returned 36 scores and the exact frozen threshold of 0.0166358595194085 for SYN-002 at hour 48.

Railway CLI reported that the deployed `railway.toml` configuration remains supported until 1 January 2027. Migrate the deployment configuration before the next rebuild after that date.

If a hosted gate fails, withdraw the online URL or disable its public domain, revoke credentials if appropriate, and use the labeled film or the unchanged local demonstration. The local recovery ref **recovery/pre-orbital** points to **6c48c5bbe0394f6daaf453933aa51567588f3cae**.
