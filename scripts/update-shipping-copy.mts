/**
 * Replaces the placeholder "free shipping over $75" wording stored in Shopify metaobjects
 * (announcement bar + FAQ) with the client's real rates (2026-11-27). Edits in place, never deletes.
 *
 *   npx tsx --env-file=.env scripts/update-shipping-copy.mts --dry-run
 *   npx tsx --env-file=.env scripts/update-shipping-copy.mts
 */
import { admin, check, DRY_RUN, log } from "./lib/admin.mts";

const ANNOUNCEMENT = "US shipping from $9.99 · Express available";
const FAQ = {
  question: "How much is shipping?",
  answer:
    "US orders: USPS (3–8 days) $9.99 · FedEx 2nd Day Air (2–3 days) $14.99 · Overnight (1–2 days) $49.99. International orders ship for a flat $49.99. You choose your option at checkout and see the exact total before you pay.",
};

type Entry = { id: string; handle: string; fields: { key: string; value: string | null }[] };

async function entries(type: string) {
  const r = await admin<{ metaobjects: { nodes: Entry[] } }>(
    `query($t: String!) { metaobjects(type: $t, first: 100) { nodes { id handle fields { key value } } } }`,
    { t: type },
  );
  return r.metaobjects.nodes;
}

async function update(id: string, fields: Record<string, string>, label: string) {
  log.create(`update ${label} → ${JSON.stringify(fields)}`);
  if (DRY_RUN) return;
  const r = await admin(
    `mutation($id: ID!, $m: MetaobjectUpdateInput!) { metaobjectUpdate(id: $id, metaobject: $m) { userErrors { field message } } }`,
    { id, m: { fields: Object.entries(fields).map(([key, value]) => ({ key, value })) } },
  );
  check(r.metaobjectUpdate, label);
}

// Also matches the first replacement text (too long for mobile), so re-runs converge.
const mentionsFree = (e: Entry) =>
  e.fields.some((f) => /free shipping|complimentary|\$75|FedEx 2nd Day & Overnight available/i.test(f.value ?? ""));

console.log(`\nShipping copy ${DRY_RUN ? "(DRY RUN — no changes)" : "(LIVE)"}\n`);
try {
  for (const e of (await entries("announcement")).filter(mentionsFree)) await update(e.id, { text: ANNOUNCEMENT }, `announcement /${e.handle}`);
  for (const e of (await entries("faq_item")).filter(mentionsFree)) {
    const q = e.fields.find((f) => f.key === "question")?.value ?? "";
    if (/free shipping/i.test(q)) await update(e.id, FAQ, `faq /${e.handle}`);
    else log.info(`faq /${e.handle} mentions free shipping in passing — review by hand: "${q}"`);
  }
  console.log("\nDone.");
} catch (e) {
  console.error(`\n❌ ${(e as Error).message}\n`);
  process.exit(1);
}
