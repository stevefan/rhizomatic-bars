# The Lantern Crossing

Open [the standalone demo](The%20Lantern%20Crossing.html) or read [the walkthrough](For%20Wendell.txt). The zip is the handoff for Wendell. No installation needed.

## Build and test

With Node 24, npm, git, curl and shasum, run these from a fresh checkout.

    sh setup.sh
    npm ci --ignore-scripts
    node build.js
    node test.js

The test uses installed Chrome via Playwright. It refreshes screenshots and a randomly signed sample. Recreate the zip with the command below.

    zip -j "Lantern Crossing - for Wendell.zip" "The Lantern Crossing.html" "For Wendell.txt" "Sample crossing.json"

## What runs

- [Wendell Britt’s move-engine.ts](https://github.com/wendell-britt/bars-engine/blob/1f40ea447ced2bc2a06f449bab2fe129f7fa183f/src/lib/quest-grammar/move-engine.ts) supplies the move lookup and energy function. Six moves appear in the original branching story. The private backend and real balances are untouched. No general license was apparent at the public BARS repo root. This build is for direct review with Wendell. Confirm redistribution terms before a wider release.
- [Mykola Bilokonsky’s TypeScript sources](https://github.com/bombadil-labs/rhizomatic/tree/fd24f20c09dddc0fe438818200b4a4a2e2da73c2/typescript) encode, sign and check assertions, prepare and inspect AT JSON records, compile and run two relational programs. browser.js supplies browser equivalents for the Node primitives this subset calls. Node tests use the original primitives. No SQLite or server runs in the browser.
- engine.js signs an ordered triple of BARS IDs and the game version. The adapter resolves those IDs to three energy deltas. Each program filters one typed row. Ember sums energy. Willow counts negative deltas, equivalent to Control for this pinned table. The app maps a returned row to a token. Each signed ruling links to the player Ref and binds the rule pin, threshold, role and outcome. Readers reconstruct the allowed program and execute it again. This is application-level recomputation. It does not export Rhizomatic Replay objects or execute arbitrary imported code. The estuary is a third scene with its own local redemption rule. Redemption is illustrative and repeatable.
- The HTML contains all code, notices and artwork. Signing keys are fresh per assertion. A successful check authenticates the included bytes under the supplied keys. It cannot authenticate a GM's identity, establish independent people, or prove real play. An imported file can omit a ruling. Keep your own copy and compare the original quest reference.

## Moving between machines

Each pair in the JSON envelope contains the AT records for one assertion and its detached proof. Each record has collection, rkey, cid and value. The collection is pub.rhizomatic.object2p1. The local carrier tag did:example:offline is a placeholder, never a verified identity. The outer JSON and slot ordering are demo-specific. No repository, account, relay, withdrawal history or network sync is required.

[Myk's carrier notes](https://github.com/bombadil-labs/rhizomatic/blob/fd24f20c09dddc0fe438818200b4a4a2e2da73c2/docs/alg2/atproto.md) and [disposable PDS trials](https://github.com/bombadil-labs/rhizomatic/blob/fd24f20c09dddc0fe438818200b4a4a2e2da73c2/typescript/trials/pds/REPORT.md) provide the next experiment. With explicit approval and fictional data, publish each participant's own records to their own PDS. Exchange a manifest of repository DIDs, collection, record keys and expected CIDs alongside an independently agreed quest Ref and trusted GM keys. Fetch records via com.atproto.repo.getRecord, verify transport and signatures separately, and re-run the pinned rules. A missing record should be shown as incomplete. Decide how to handle conflicting versions and withdrawals before live use. Public repositories are unsuitable for private coaching history. See [AT repositories](https://atproto.com/guides/data-repos).

## Hosting

[Play the hosted demo](https://lantern.stevenfan.dev/). The site is publicly reachable and requests no indexing. Only the standalone game is served. The server receives page requests. Gameplay and file operations remain in the browser.

The existing rhizomia-hil Caddy container imports /etc/caddy/lantern.caddy from its Caddyfile. The host mount is /pds/caddy/etc/caddy. The site configuration is in deploy/lantern.caddy. deploy/dns.json records the initial Route 53 CREATE and should not be reapplied during updates. Publishing is manual. After testing a new build, replace only lantern/index.html atomically and compare the HTTPS response with the local build.

    ssh root@5.78.90.96 'set -e; cd /pds/caddy/etc/caddy; cat > lantern.next; chmod 644 lantern.next; mv lantern.next lantern/index.html' < 'The Lantern Crossing.html'
    curl -fsS https://lantern.stevenfan.dev/ | cmp - 'The Lantern Crossing.html'
