# The Lantern Crossing

Open [the standalone demo](The%20Lantern%20Crossing.html) or read [the walkthrough](For%20Wendell.txt). The zip is the handoff for Wendell. No installation needed.

## Build and test

With Node 24, npm, git, curl, cwebp and shasum, run these from a fresh checkout.

    sh setup.sh
    npm ci --ignore-scripts
    node build.js
    node test.js
    node live-test.js

The test uses installed Chrome via Playwright. It refreshes screenshots and a randomly signed sample. Recreate the zip with the command below.

    zip -j "Lantern Crossing - for Wendell.zip" "The Lantern Crossing.html" "For Wendell.txt" "Sample crossing.json"

## What runs

- [Wendell Britt’s move-engine.ts](https://github.com/wendell-britt/bars-engine/blob/1f40ea447ced2bc2a06f449bab2fe129f7fa183f/src/lib/quest-grammar/move-engine.ts) supplies the move lookup and energy function. Six moves appear in the original branching story. The private backend and real balances are untouched. No general license was apparent at the public BARS repo root. This build is for direct review with Wendell. Confirm redistribution terms before a wider release.
- [Mykola Bilokonsky’s TypeScript sources](https://github.com/bombadil-labs/rhizomatic/tree/fd24f20c09dddc0fe438818200b4a4a2e2da73c2/typescript) encode, sign and check assertions, prepare and inspect AT JSON records, compile and run two relational programs. browser.js supplies browser equivalents for the Node primitives this subset calls. Node tests use the original primitives. No SQLite or server runs in the browser.
- engine.js signs an ordered triple of BARS IDs and the game version. The adapter resolves those IDs to three energy deltas. Each program filters one typed row. Ember sums energy. Willow counts negative deltas, equivalent to Control for this pinned table. The app maps a returned row to a token. Each signed ruling links to the player Ref and binds the rule pin, threshold, role and outcome. Readers reconstruct the allowed program and execute it again. This is application-level recomputation. It does not export Rhizomatic Replay objects or execute arbitrary imported code. The estuary is a third scene with its own local redemption rule. Redemption is illustrative and repeatable.
- The HTML contains all code, notices and artwork. Signing keys are fresh per assertion. A successful check authenticates the included bytes under the supplied keys. It cannot authenticate a GM's identity, establish independent people, or prove real play. An imported file can omit a ruling. Keep your own copy and compare the original quest reference.

## Moving between machines

Each pair in the JSON envelope contains the AT records for one assertion and its detached proof. Each record has collection, rkey, cid and value. The collection is pub.rhizomatic.object2p1. The local carrier tag did:example:offline is a placeholder, never a verified identity. The outer JSON and slot ordering are demo-specific. Offline mode requires no repository, account, relay or network sync.

## Two live seats

Solo play stays local. Open the private host URL on the deployed site, play a crossing and choose **Host live as Ember**. Copy the Willow invite and send it to the second Game Master. Keep each address private. The server checks a separate bearer capability for each seat. No link grants the account password. Anyone who obtains a link can act as that seat. A signature proves authorship by an ephemeral key, without proving a person’s identity.

Each public room is stored in a single AT repository. The gateway writes signed bodies and proofs using [Rhizomatic’s AT carrier](https://github.com/bombadil-labs/rhizomatic/blob/fd24f20c09dddc0fe438818200b4a4a2e2da73c2/docs/alg2/atproto.md) under pub.rhizomatic.object2p1. A dev.stevenfan.lantern.room record keyed by the quest Ref points to the current pairs. Each update batches the new objects and room pointer through [applyWrites](https://github.com/bluesky-social/atproto/blob/main/lexicons/com/atproto/repo/applyWrites.json). Old signatures remain public. No personal names or capabilities are needed in the records. Use fictional moves only.

The gateway checks the quest, role, signature and reward. One process serializes writes and rejects stale replacements for the same seat. Browsers poll every 4.5 seconds while visible. The gateway refreshes unchanged rooms after 20 seconds and reads back its own writes immediately. A restart rebuilds state from the PDS. Keep one writer. No relay, external identity verification, automatic withdrawal handling or private data support is provided.

## Deployment

The [hosted game](https://lantern.stevenfan.dev/) loads a small HTML shell, the compressed game bundle and WebP art. The standalone HTML and zip are for offline play. The PDS gateway only accepts the live table operations. Keep credentials outside the repository and web root.

1. Configure a dedicated PDS writer. In a root-only /etc/lantern/rooms.env on the host, set ACCOUNT to the writer handle, APP_PASSWORD to an app password and HOST_SECRET to 32 random bytes encoded as 64 lowercase hex characters. The private launch URL ends in /#host= followed by that secret. Rotating the secret invalidates all seat URLs.
2. Build and test. Run bash deploy/rooms.sh to install the isolated gateway. Then run bash deploy/site.sh to publish the browser assets and validate and reload the Caddy site. Review the target host first. The DNS file documents initial setup only.
3. The default live-test.js runs two browsers against an in-memory repository fixture. LIVE_TEST=1 node live-test.js reads the host secret from stdin and publishes a synthetic quest and three signed rulings on the configured live deployment. Run that mode only when public test records are appropriate.

All deployment steps are manual. No account secrets belong in Git, links in public issues, or screenshots.

## Check a real crossing

With the build dependencies installed and setup.sh complete, run `node verify-room.js`. This reads the public test crossing directly from lantern.pds.stevenfan.dev, checks the signatures, reconstructs the three BARS moves and reruns both rules. Pass another 64-character quest Ref as the first argument to inspect another room. Never paste a private seat URL into a public issue.

The live test on December 29, 2026 UTC used separate Chrome contexts. Both seats signed concurrently. Willow could not create a room or submit an Ember ruling. A refresh preserved both rewards. Raising Ember’s minimum from 2 to 3 removed Sunflame while Silver Reed remained. The verifier reads current records from the PDS and trusts the PDS for the current room pointer. It does not verify a full repository history or establish the human identity of a signer.
