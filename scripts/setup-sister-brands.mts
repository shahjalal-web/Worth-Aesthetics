/**
 * Sister brands (lib/brands.ts): one smart collection per brand (VENDOR = brand name), and a
 * `VENDOR NOT_EQUALS` rule added to Worth Aesthetics' own type/price collections so the brand
 * stays segmented. Idempotent; edits rules in place, never deletes.
 *
 *   npx tsx --env-file=.env scripts/setup-sister-brands.mts --dry-run
 *   npx tsx --env-file=.env scripts/setup-sister-brands.mts
 */
import { admin, check, DRY_RUN, log } from "./lib/admin.mts";

const BRANDS = [
  {
    vendor: "Treasure Coast Peptides",
    handle: "treasure-coast-peptides",
    description:
      "Treasure Coast Peptides is our sister line of focused, single-peptide serums — the same peptide expertise, in a fresh coastal format.",
  },
];

/** Worth Aesthetics collections whose rules (type / price) would otherwise pull sister-brand products in. */
const HOUSE_COLLECTIONS = ["shop-all", "serums", "creams-moisturizers", "cleansers", "toners", "hair-scalp", "sets", "accessories"];

type Rule = { column: string; relation: string; condition: string };
type Coll = { id: string; handle: string; ruleSet: { appliedDisjunctively: boolean; rules: Rule[] } | null };

async function collection(handle: string) {
  const r = await admin<{ collectionByIdentifier: Coll | null }>(
    `query($h: String!) { collectionByIdentifier(identifier: { handle: $h }) { id handle ruleSet { appliedDisjunctively rules { column relation condition } } } }`,
    { h: handle },
  );
  return r.collectionByIdentifier;
}

console.log(`\nSister brands ${DRY_RUN ? "(DRY RUN — no changes)" : "(LIVE)"}\n`);
try {
  const pubs = await admin<{ publications: { nodes: { id: string; name: string }[] } }>(`query { publications(first: 25) { nodes { id name } } }`);
  const headless = pubs.publications.nodes.find((p) => /headless/i.test(p.name))?.id;
  if (!headless) throw new Error("Headless publication not found");

  for (const b of BRANDS) {
    const existing = await collection(b.handle);
    if (existing) log.skip(`collection /${b.handle}`);
    else {
      log.create(`collection /${b.handle} (smart: vendor = ${b.vendor})`);
      if (!DRY_RUN) {
        const r = await admin(
          `mutation($input: CollectionInput!) { collectionCreate(input: $input) { collection { id } userErrors { field message } } }`,
          {
            input: {
              title: b.vendor,
              handle: b.handle,
              descriptionHtml: `<p>${b.description}</p>`,
              ruleSet: { appliedDisjunctively: false, rules: [{ column: "VENDOR", relation: "EQUALS", condition: b.vendor }] },
            },
          },
        );
        check(r.collectionCreate, `collection ${b.handle}`);
        const pub = await admin(
          `mutation($id: ID!, $input: [PublicationInput!]!) { publishablePublish(id: $id, input: $input) { userErrors { field message } } }`,
          { id: r.collectionCreate.collection.id, input: [{ publicationId: headless }] },
        );
        check(pub.publishablePublish, `publish ${b.handle}`);
      }
    }

    for (const handle of HOUSE_COLLECTIONS) {
      const c = await collection(handle);
      if (!c?.ruleSet) {
        log.info(`/${handle}: ${c ? "manual collection" : "not found"} — skipped`);
        continue;
      }
      if (c.ruleSet.appliedDisjunctively) {
        log.info(`/${handle}: rules are OR-ed — an exclusion rule can't work there, review by hand`);
        continue;
      }
      const has = c.ruleSet.rules.some((r) => r.column === "VENDOR" && r.relation === "NOT_EQUALS" && r.condition === b.vendor);
      if (has) {
        log.skip(`/${handle} already excludes ${b.vendor}`);
        continue;
      }
      log.create(`rule on /${handle}: vendor ≠ ${b.vendor}`);
      if (DRY_RUN) continue;
      const r = await admin(
        `mutation($input: CollectionInput!) { collectionUpdate(input: $input) { userErrors { field message } } }`,
        {
          input: {
            id: c.id,
            ruleSet: {
              appliedDisjunctively: false,
              rules: [...c.ruleSet.rules, { column: "VENDOR", relation: "NOT_EQUALS", condition: b.vendor }],
            },
          },
        },
      );
      check(r.collectionUpdate, `rules ${handle}`);
    }
  }
  console.log("\nDone.");
} catch (e) {
  console.error(`\n❌ ${(e as Error).message}\n`);
  process.exit(1);
}
