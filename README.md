# Treasury

An open and transparent class treasury. Every income, expense, and balance is public, without exposing student identities.

Site: https://www.kastreasury.my.id

## Features

- **Public home page**: total funds across all programs, a chart, and the transaction history. Students appear as random IDs.
- **Tiered navigation**: program, semester, then class (up to 8 programs, 4 classes per semester).
- **SHA-256 block chain**: each transaction contains the hash of the previous one. If data is changed outside the app, the broken chain is detected.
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

## Roles and security

The site is static (GitHub Pages). Data lives in Firebase, and access is enforced by **Firestore rules on the server**, not by the interface.

| Role | Can |
|---|---|
| Visitor | View public data. No write access. |
| Treasurer | Signs in with a personal account. Sees only their own class, and can only **add** transactions to it. Cannot edit or delete. |
| Dev | Manages classes, students, exchange rate, and treasurer accounts (create and revoke). |

- Every new transaction records the author's UID and the server time.
- A leaked treasurer account only affects that treasurer's class, and can only add entries.
- An account that signs up on its own, without a role, has no access to data.
- The Firebase config in the code is not a secret. Security comes from the Firestore rules.
- Do not put real student names, PINs, or secret keys in a public repo.

## Data structure (Firestore)

| Document | Contents |
|---|---|
| `meta/app` | general settings and class order |
| `kelas/{id}` | class settings and student list |
| `kelas/{id}/trx/{id}` | one transaction per document |
| `users/{uid}` | role and class for each treasurer account |

## Repo layout

| File | Purpose |
|---|---|
| `index.html` | main page |
| `style.css` | styling |
| `app.js` | core logic: classes, transactions, hash chain |
| `nav.js` | navigation and layout adjustments |
| `home.js` | tiered home page, chart, history |
| `cloud.js` | Firebase login, per-class sync, treasurer account management |
| `firebase.js` | Firebase config |
| `sw.js` | service worker (network-first) |
| `CNAME` | custom domain for GitHub Pages (do not delete) |
| `explorer/` | Cash Explorer |
| `data/` | public CSVs: ledger and class list |

## Run your own

1. Create a Firebase project and enable **Authentication** (Email/Password) and **Firestore**.
2. Fill in the config in `firebase.js`, and replace the dev UID in `cloud.js` and in the Firestore rules.
3. Publish the Firestore rules.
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
- Ledger export: the **Buat ledger.csv** button in Settings generates `data/ledger.csv`.
