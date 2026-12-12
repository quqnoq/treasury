# Security and privacy notes

## Data classification

| Data | Storage | Intended access |
|---|---|---|
| Class roster (names, student numbers, payment progress) | `kelas/{id}.json` in Firestore | Administrator and the treasurer assigned to that class only |
| Individual transaction documents | `kelas/{id}/trx/{id}` in Firestore | Administrator and the treasurer assigned to that class only |
| Treasurer role and account details | `users/{uid}` in Firestore | The account owner can read its own role; administrator can manage accounts |
| `meta/app` | Firestore | Administrator only |
| `meta/ringkasan` | Firestore | Public; contains aggregate class information only |
| `votes/{id}` and ballot subcollections | Firestore | Administrator and treasurers only |
| `votes_public/{id}` | Firestore | Public; finalized vote details and hashes, without proposer UID or name |
| `data/*.csv` and `anchors/` | Public GitHub Pages files | Public; publish pseudonymous IDs and only information intended for everyone |

A public repository and GitHub Pages are not private storage. Do not put names, student numbers, email addresses, phone numbers, private receipt links, QRIS secrets, or account credentials in CSV files, static assets, commit history, or public proof files. A pseudonymous ID is still linkable if a separate public mapping exists.

## Firestore rules

`firestore.rules` is a restrictive starting point matching the current client data paths. It allows anonymous reads only for explicitly public summaries, public class data, and sanitized finalized voting history. Private votes and ballots are limited to the administrator and treasurers. Roster documents are scoped to the assigned class; treasurers can create transaction records but not update/delete them.

Before deploying:

1. Confirm the administrator UID in `js/cloud.js` and `firestore.rules` is the intended account.
2. Test the rules against the active Firebase project with the Firestore Emulator or Rules Playground. Cover anonymous reads/writes, cross-class reads/writes, self-promotion, malformed transaction fields, treasurer append, and administrator operations.
3. Confirm the deployed schema and any legacy `kas/main` migration needs. This ruleset intentionally denies access to `kas/**`.
4. Deploy the rules in Firebase Console or with `firebase deploy --only firestore:rules --project treasury-class`. Committing this file does **not** deploy it. After deployment, sign in as dev once so existing finalized votes are copied to `votes_public` without the private `by` and `nama` fields.
5. Keep account provisioning disabled for public sign-up; create treasurer accounts only through the administrator flow.

The web client still contains the public Firebase project configuration and administrator UID. Neither is a secret or an authorization boundary; the deployed rules are the security boundary. Do not treat UI hiding, role flags, local storage, or client-side hash checks as authorization.

## Public ledger checks

Before publishing or regenerating `data/ledger.csv`, verify that the export contains no direct identifiers and that `proof` values are intentionally public, stable links without private query tokens. Review `data/id_publik.csv` and commit history for mappings back to real students. Remove accidental disclosures from the current public files and address historical commits separately; deleting a file in a new commit does not erase it from Git history or existing clones.

This document is operational guidance, not a legal privacy notice. Explain the actual data collection, retention, access, and contact process to users before collecting real student information.
