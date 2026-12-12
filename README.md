# Treasury

An open and transparent class treasury. Every income, expense, and balance is public, and student names are never published.

Site: https://www.kastreasury.my.id

## Features

- **Public home page**: total funds across all programs, program tiles, and a transaction history table. Students appear as random IDs.
- **History table**: columns Date, ID, Amount and Age. Switch between Transaksi, Hari, Minggu and Bulan (grouped totals), choose 10, 25 or 50 rows per page, and page through with Terbaru, Lebih baru, Lebih lama and Terlama.
- **Transaction detail**: tap an income row to see its hash, the previous hash, a "Hash valid" badge recomputed from the class chain, previous and next transaction buttons, and a **Bukti keaslian** card (Merkle root, timestamp status, who recorded it).
- **Catatan (expense note)**: tap "Catatan" on an expense row to see the description, amount, date and the receipt (**Bukti nota**).
- **Search**: the search icon finds transactions across all classes by ID or description, and opens the same detail screens.
- **Tiered navigation**: program, semester, then class (up to 8 programs, 4 classes per semester).
- **SHA-256 block chain**: each transaction contains the hash of the previous one. If data is changed outside the app, the broken chain is detected.
- **Daily timestamp (OpenTimestamps)**: a GitHub Action fingerprints `data/ledger.csv` every day (00:00 WIB) and anchors it to the Bitcoin blockchain. The manifest and proof are stored in `anchors/`. The transaction detail screen compares a transaction with `ledger.csv` and the latest anchor: not in ledger, waiting for the next anchor, or anchored. It only checks that the proof file contains a Bitcoin attestation; it is not a full OpenTimestamps verification.
- **Pay dues**: students pick their class and name, then scan the class QRIS, whose hash is verified.
- **Summary and CSV**: paid-up status per month, downloadable.
- **Cash Explorer** (`explorer/`): browse the ledger in a block-explorer style from `data/*.csv`.
- Automatic USD exchange rate, and light or dark theme.
- Installable as an app (PWA), works offline with the last loaded data.

## Class code

Format `SI SEM1 A1 S`:

| Part | Meaning |
|---|---|
| `SI` | program |
| `SEM1` | semester |
| `A1` | class name |
| `S` / `M` | day / night shift |

## Privacy

- Each student is represented by a random public ID. The file that maps IDs to real names stays private and is never committed to this repo.
- IDs are pseudonyms, not full anonymity. Dates and amounts are public, so someone who already knows when a student paid can link that payment to the ID. Keep descriptions free of names.

## Roles and security

The site is static (GitHub Pages). Data lives in Firebase, and access is enforced by **Firestore rules on the server**, not by the interface.

| Role | Can |
|---|---|
| Visitor | View public data. No write access. |
| Treasurer | Signs in with a personal account. Sees only their own class, and can only **add** transactions to it. Cannot edit or delete. |
| Dev | Manages classes, students, exchange rate, and treasurer accounts (create and revoke). |

- Every new transaction records the author's UID (`by`) and the server time (`ts`). The "Dicatat oleh" row on the detail screen is derived from `by`, which the Firestore rules force to equal the signed-in user, so it cannot be faked from the app.
- This is not a cryptographic signature. The hash chain and the daily Bitcoin timestamp are what detect tampering.
- A leaked treasurer account only affects that treasurer's class, and can only add entries.
- An account that signs up on its own, without a role, has no access to data.
- The Firebase config in the code is not a secret. Security comes from the Firestore rules.
- Do not put real student names, student numbers, PINs, or secret keys in a public repo.

## Data structure (Firestore)

| Document | Contents |
|---|---|
| `meta/app` | general settings and class order |
| `kelas/{id}` | class settings and student list |
| `kelas/{id}/trx/{id}` | one transaction per document. Fields: `t`, `n`, `w`, `m`, `f`, `to`, `note`, `d`, `p`, `h`, `i`, `by`, `ts`, and an optional `proof` (receipt link or file name, text up to 300 characters) |
| `users/{uid}` | role and class for each treasurer account |

## Public data (`data/`)

| File | Contents |
|---|---|
| `ledger.csv` | columns `date,pid,type,amount,description,proof` |
| `classes.csv` | class list |
| `id_publik.csv` | public ID pool |

## Repo layout

| File | Purpose |
|---|---|
| `index.html` | main page |
| `css/style.css` | styling |
| `js/app.js` | core logic: classes, transactions, hash chain, public detail and Catatan screens, timestamp check |
| `js/nav.js` | navigation and layout adjustments |
| `js/home.js` | tiered home page, history table, search panel (`#psr`), chart |
| `js/cloud.js` | Firebase login, per-class sync, treasurer account management |
| `js/firebase.js` | Firebase config |
| `firestore.rules` | Firestore access control |
| `firebase.json` | Firebase CLI rules configuration |
| `assets/voting.js` | Voting UI and privacy-safe public history projection |
| `sw.js` | service worker (network-first) |
| `CNAME` | custom domain for GitHub Pages (do not delete) |
| `assets/` | voting interface assets |
| `explorer/` | Cash Explorer, and `dcr.js` (public IDs and ledger export) |
| `data/` | public CSVs: ledger, class list and public ID pool |
| `anchors/` | daily OpenTimestamps manifests and proofs |
| `.github/workflows/anchor.yml` | the daily anchoring job |

The root keeps `index.html`, GitHub Pages configuration, PWA files and icons so their public URLs remain unchanged.

## Run your own

1. Create a Firebase project and enable **Authentication** (Email/Password) and **Firestore**.
2. Fill in the config in `js/firebase.js`, and replace the dev UID in `js/cloud.js` and in the Firestore rules.
3. Deploy the Firestore rules with `firebase deploy --only firestore:rules --project treasury-class`. Verify the project and admin/bot UIDs first. Public voting history is copied to `votes_public` without the proposer UID or name; sign in as dev once after deploying to publish existing finalized votes.
4. Enable GitHub Pages from the `main` branch.
5. Sign in as dev, then create classes and treasurer accounts with the **Bendahara** (Treasurer) button.

Account sign-up (`Enable create`) only needs to be on temporarily while creating treasurer accounts, then turn it off again.

### Custom domain (optional)

1. Point your DNS to GitHub Pages: a `CNAME` record for `www` to `<user>.github.io`, and four `A` records for the root domain (`185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`). If you use Cloudflare, keep these records on **DNS only**.
2. Set the custom domain in the repo under **Settings, Pages**, then enable **Enforce HTTPS** once the certificate is ready.
3. Add the domain to **Firebase Authentication, Authorized domains**.
4. Add `https://your-domain/*` to the API key's website restrictions in Google Cloud.

## Notes

- After changing files, bump the cache version in `sw.js` (`treasury-vN`) so the changes are picked up.
- Ledger export: the **Buat ledger.csv** button in Settings generates `data/ledger.csv`. This is temporarily unavailable because `explorer/dcr.js` is incomplete (the file ends in the middle of `dlCsv`); until it is restored, update `data/ledger.csv` by hand.
- Element ids: the public search panel uses `#psr`. `#sr` is the class view search results container in `app.js`, so do not reuse it for a full-screen overlay.

## 4EVERLAND deployment

The repository includes `.github/workflows/deploy-4everland.yml`. Add these repository Actions secrets:

| Secret | Value |
|---|---|
| `FOUREVERLAND_TOKEN` | The 4EVERLAND Hosting API token |
| `FOUREVERLAND_PROJECT_ID` | The existing 4EVERLAND Hosting project ID |

The workflow deploys `main` automatically and can also be started manually through **Actions > Deploy to 4EVERLAND > Run workflow**.
