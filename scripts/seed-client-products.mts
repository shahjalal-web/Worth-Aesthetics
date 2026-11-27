/**
 * Puts the client's REAL product photos (scripts/client-catalog.mts) on the live store.
 *
 *   npx tsx scripts/prepare-client-media.mts                                  # 1. build 4:5 images locally
 *   npx tsx --env-file=.env scripts/seed-client-products.mts --dry-run        # 2. see the plan
 *   npx tsx --env-file=.env scripts/seed-client-products.mts                  # 3. apply
 *   npx tsx --env-file=.env scripts/seed-client-products.mts --hide-demo      #    + set `demo` products to DRAFT
 *
 * Existing products: title/description/size label refreshed, old placeholder images DETACHED
 * (fileUpdate referencesToRemove — the files stay in Admin → Content → Files, nothing deleted),
 * client photos attached in catalogue order.
 * New products: created ACTIVE with placeholder prices (tag `tbc`) and published to Headless.
 * Idempotent: media is matched by alt text, products by handle — re-running changes nothing.
 * `--hide-demo` only flips status to DRAFT (reversible in Shopify admin). Never deletes anything.
 */
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { admin, check, DRY_RUN, log } from "./lib/admin.mts";
import { CLIENT_PRODUCTS, OUT_DIR, type ProductSeed } from "./client-catalog.mts";

const HIDE_DEMO = process.argv.includes("--hide-demo");

const TYPES: Record<string, string> = {
  subtitle: "single_line_text_field",
  active_complex: "single_line_text_field",
  size_label: "single_line_text_field",
  badge: "single_line_text_field",
  routine_step: "single_line_text_field",
  benefits: "list.single_line_text_field",
  skin_concerns: "list.single_line_text_field",
  skin_types: "list.single_line_text_field",
  how_to_use: "rich_text_field",
  key_ingredients: "list.metaobject_reference",
};

const metafieldsFor = (meta: ProductSeed["meta"], ingredientRefs: string[] = []) =>
  Object.entries({ ...meta, ...(ingredientRefs.length ? { key_ingredients: ingredientRefs } : {}) })
    .filter(([, v]) => v != null)
    .map(([key, v]) => ({ namespace: "worth", key, type: TYPES[key], value: Array.isArray(v) ? JSON.stringify(v) : String(v) }));

async function upload(file: string): Promise<string> {
  const full = path.join(process.cwd(), OUT_DIR, file);
  const [bytes, info] = await Promise.all([readFile(full), stat(full)]);
  const staged = await admin(
    `mutation($input: [StagedUploadInput!]!) {
      stagedUploadsCreate(input: $input) { stagedTargets { url resourceUrl parameters { name value } } userErrors { field message } }
    }`,
    { input: [{ filename: file, mimeType: "image/jpeg", resource: "IMAGE", httpMethod: "POST", fileSize: String(info.size) }] },
  );
  check(staged.stagedUploadsCreate, `stage ${file}`);
  const target = staged.stagedUploadsCreate.stagedTargets[0];
  const form = new FormData();
  for (const p of target.parameters) form.append(p.name, p.value);
  form.append("file", new Blob([bytes], { type: "image/jpeg" }), file);
  const res = await fetch(target.url, { method: "POST", body: form });
  if (!res.ok) throw new Error(`upload ${file} failed: ${res.status}`);
  return target.resourceUrl;
}

async function ingredientIds(handles: string[] = []) {
  const ids: string[] = [];
  for (const handle of handles) {
    const r = await admin<{ metaobjectByHandle: { id: string } | null }>(
      `query($h: MetaobjectHandleInput!) { metaobjectByHandle(handle: $h) { id } }`,
      { h: { type: "ingredient", handle } },
    );
    if (r.metaobjectByHandle) ids.push(r.metaobjectByHandle.id);
  }
  return ids;
}

type Existing = { id: string; title: string; status: string; media: { nodes: { id: string; alt: string | null }[] } };

async function findProduct(handle: string) {
  const r = await admin<{ productByIdentifier: Existing | null }>(
    `query($h: String!) { productByIdentifier(identifier: { handle: $h }) { id title status media(first: 50) { nodes { id alt } } } }`,
    { h: handle },
  );
  return r.productByIdentifier;
}

/** Wait until Shopify has processed new media, then put it first in catalogue order. */
async function orderMedia(productId: string, alts: string[]) {
  for (let i = 0; i < 20; i++) {
    const p = await admin<{ product: { media: { nodes: { id: string; alt: string | null; status: string }[] } } }>(
      `query($id: ID!) { product(id: $id) { media(first: 50) { nodes { id alt status } } } }`,
      { id: productId },
    );
    const nodes = p.product.media.nodes;
    if (nodes.every((n) => n.status !== "PROCESSING" && n.status !== "UPLOADED")) {
      const moves = alts
        .map((alt, newPosition) => ({ id: nodes.find((n) => n.alt === alt)?.id, newPosition: String(newPosition) }))
        .filter((m): m is { id: string; newPosition: string } => !!m.id);
      const r = await admin(
        `mutation($id: ID!, $moves: [MoveInput!]!) { productReorderMedia(id: $id, moves: $moves) { mediaUserErrors { field message } } }`,
        { id: productId, moves },
      );
      check({ userErrors: r.productReorderMedia.mediaUserErrors }, `reorder media ${productId}`);
      return;
    }
    await new Promise((r) => setTimeout(r, 1500));
  }
  log.info(`media still processing for ${productId} — order may need a re-run`);
}

console.log(`\nWorth Aesthetics — client product photos ${DRY_RUN ? "(DRY RUN — no changes)" : "(LIVE)"}\n`);
try {
  const pubs = await admin<{ publications: { nodes: { id: string; name: string }[] } }>(`query { publications(first: 25) { nodes { id name } } }`);
  const headless = pubs.publications.nodes.find((p) => /headless/i.test(p.name))?.id;
  if (!headless) throw new Error("Headless publication not found");

  for (const p of CLIENT_PRODUCTS) {
    const found = await findProduct(p.handle);
    const wanted = p.media.map((m) => m.alt);
    const refs = await ingredientIds(p.ingredients);

    if (!found) {
      if (p.existing) log.info(`expected /${p.handle} to exist — creating it instead`);
      log.create(`product /${p.handle} — "${p.title}", ${p.productType}, $${p.price} (placeholder), ${p.media.length} image(s), ACTIVE`);
      if (DRY_RUN) continue;
      const media = [];
      for (const m of p.media) media.push({ originalSource: await upload(m.out), mediaContentType: "IMAGE", alt: m.alt });
      const created = await admin(
        `mutation($product: ProductCreateInput!, $media: [CreateMediaInput!]) {
          productCreate(product: $product, media: $media) { product { id variants(first: 1) { nodes { id } } } userErrors { field message } }
        }`,
        {
          product: {
            title: p.title,
            handle: p.handle,
            productType: p.productType,
            vendor: p.vendor ?? "Worth Aesthetics",
            descriptionHtml: p.descriptionHtml,
            tags: p.tags,
            status: "ACTIVE",
            metafields: metafieldsFor(p.meta, refs),
          },
          media,
        },
      );
      check(created.productCreate, `product ${p.handle}`);
      const productId = created.productCreate.product.id;
      const priced = await admin(
        `mutation($productId: ID!, $variants: [ProductVariantsBulkInput!]!) {
          productVariantsBulkUpdate(productId: $productId, variants: $variants) { userErrors { field message } }
        }`,
        { productId, variants: [{ id: created.productCreate.product.variants.nodes[0].id, price: p.price, inventoryItem: { tracked: false } }] },
      );
      check(priced.productVariantsBulkUpdate, `price ${p.handle}`);
      const pub = await admin(
        `mutation($id: ID!, $input: [PublicationInput!]!) { publishablePublish(id: $id, input: $input) { userErrors { field message } } }`,
        { id: productId, input: [{ publicationId: headless }] },
      );
      check(pub.publishablePublish, `publish ${p.handle}`);
      await orderMedia(productId, wanted);
      continue;
    }

    // Existing product: refresh copy, swap placeholder media for client photos.
    const stale = found.media.nodes.filter((n) => !wanted.includes(n.alt ?? ""));
    const missing = p.media.filter((m) => !found.media.nodes.some((n) => n.alt === m.alt));
    if (found.title !== p.title) log.create(`rename /${p.handle}: "${found.title}" → "${p.title}"`);
    log.create(`update /${p.handle} — copy + tags + ${Object.keys(p.meta).join(", ")}`);
    if (stale.length) log.create(`detach ${stale.length} placeholder image(s) from /${p.handle} (kept in Content → Files)`);
    if (missing.length) log.create(`attach ${missing.length} client image(s) to /${p.handle}`);
    if (!stale.length && !missing.length) log.skip(`media on /${p.handle}`);
    if (DRY_RUN) continue;

    const media = [];
    for (const m of missing) media.push({ originalSource: await upload(m.out), mediaContentType: "IMAGE", alt: m.alt });
    const updated = await admin(
      `mutation($product: ProductUpdateInput!, $media: [CreateMediaInput!]) {
        productUpdate(product: $product, media: $media) { product { id } userErrors { field message } }
      }`,
      {
        product: { id: found.id, title: p.title, descriptionHtml: p.descriptionHtml, tags: p.tags, metafields: metafieldsFor(p.meta, refs) },
        media: media.length ? media : undefined,
      },
    );
    check(updated.productUpdate, `update ${p.handle}`);

    if (stale.length) {
      const detached = await admin(
        `mutation($files: [FileUpdateInput!]!) { fileUpdate(files: $files) { userErrors { field message } } }`,
        { files: stale.map((s) => ({ id: s.id, referencesToRemove: [found.id] })) },
      );
      check(detached.fileUpdate, `detach media ${p.handle}`);
    }
    await orderMedia(found.id, wanted);
  }

  // Demo catalogue → DRAFT (hidden from the storefront, fully restorable).
  const demo = await admin<{ products: { nodes: { id: string; handle: string; status: string }[] } }>(
    `query { products(first: 100, query: "tag:demo") { nodes { id handle status } } }`,
  );
  const visibleDemo = demo.products.nodes.filter((d) => d.status === "ACTIVE");
  if (!HIDE_DEMO) {
    if (visibleDemo.length) log.info(`${visibleDemo.length} demo products still ACTIVE — pass --hide-demo to set them to DRAFT`);
  } else {
    for (const d of visibleDemo) {
      log.create(`status DRAFT for demo /${d.handle}`);
      if (DRY_RUN) continue;
      const r = await admin(
        `mutation($product: ProductUpdateInput!) { productUpdate(product: $product) { userErrors { field message } } }`,
        { product: { id: d.id, status: "DRAFT" } },
      );
      check(r.productUpdate, `draft ${d.handle}`);
    }
  }
  console.log("\nDone.");
} catch (e) {
  console.error(`\n❌ ${(e as Error).message}\n`);
  process.exit(1);
}
