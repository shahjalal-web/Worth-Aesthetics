/**
 * Puts the client's shipping rates (2026-11-27) on the store's DEFAULT delivery profile.
 * Needs the app scopes `read_shipping, write_shipping`.
 *
 *   npx tsx --env-file=.env scripts/setup-shipping.mts --dry-run
 *   npx tsx --env-file=.env scripts/setup-shipping.mts
 *
 * Idempotent: rates are matched by name. Rates in those zones that are not in the list below are
 * switched OFF (active: false), never deleted — they can be turned back on in Shopify admin.
 */
import { admin, check, DRY_RUN, log } from "./lib/admin.mts";

type Rate = { name: string; description: string; price: string };

const ZONES: { name: string; countries: { code?: string; restOfWorld?: boolean; includeAllProvinces?: boolean }[]; rates: Rate[] }[] = [
  {
    name: "United States",
    countries: [{ code: "US", includeAllProvinces: true }],
    rates: [
      { name: "USPS", description: "3–8 business days", price: "9.99" },
      { name: "FedEx 2nd Day Air", description: "2–3 business days", price: "14.99" },
      { name: "Overnight", description: "1–2 business days", price: "49.99" },
    ],
  },
  {
    name: "International",
    countries: [{ restOfWorld: true }],
    rates: [{ name: "International", description: "Tracked international delivery", price: "49.99" }],
  },
];

type Method = { id: string; name: string; active: boolean; rateProvider: { price?: { amount: string } } | null };
type ZoneNode = {
  zone: { id: string; name: string; countries: { code: { countryCode: string | null; restOfWorld: boolean } }[] };
  methodDefinitions: { nodes: Method[] };
};

const PROFILE = `query {
  deliveryProfiles(first: 10) { nodes { id name default
    profileLocationGroups { locationGroup { id }
      locationGroupZones(first: 50) { nodes {
        zone { id name countries { code { countryCode restOfWorld } } }
        methodDefinitions(first: 50) { nodes { id name active rateProvider { ... on DeliveryRateDefinition { price { amount } } } } }
      } }
    }
  } }
}`;

const method = (r: Rate) => ({
  name: r.name,
  description: r.description,
  active: true,
  rateDefinition: { price: { amount: r.price, currencyCode: "USD" } },
});

console.log(`\nShipping rates ${DRY_RUN ? "(DRY RUN — no changes)" : "(LIVE)"}\n`);
try {
  const data = await admin<{ deliveryProfiles: { nodes: { id: string; name: string; default: boolean; profileLocationGroups: { locationGroup: { id: string }; locationGroupZones: { nodes: ZoneNode[] } }[] }[] } }>(PROFILE);
  const profile = data.deliveryProfiles.nodes.find((p) => p.default);
  if (!profile) throw new Error("No default delivery profile");
  log.info(`profile "${profile.name}" — ${profile.profileLocationGroups.length} location group(s)`);

  for (const group of profile.profileLocationGroups) {
    const zonesToCreate = [];
    const zonesToUpdate = [];
    const toDeactivate: string[] = [];

    for (const want of ZONES) {
      const existing = group.locationGroupZones.nodes.find((z) =>
        want.countries[0].restOfWorld ? z.zone.countries.some((c) => c.code.restOfWorld) : z.zone.countries.some((c) => c.code.countryCode === want.countries[0].code),
      );
      if (!existing) {
        log.create(`zone "${want.name}" with ${want.rates.map((r) => `${r.name} $${r.price}`).join(", ")}`);
        zonesToCreate.push({ name: want.name, countries: want.countries, methodDefinitionsToCreate: want.rates.map(method) });
        continue;
      }
      const methods = existing.methodDefinitions.nodes;
      const create = [];
      const update = [];
      for (const r of want.rates) {
        const m = methods.find((x) => x.name === r.name);
        if (!m) {
          log.create(`rate "${r.name}" $${r.price} in zone "${existing.zone.name}"`);
          create.push(method(r));
        } else if (!m.active || Number(m.rateProvider?.price?.amount) !== Number(r.price)) {
          log.create(`update rate "${r.name}" → $${r.price}, active`);
          update.push({ id: m.id, ...method(r) });
        } else log.skip(`rate "${r.name}" $${r.price}`);
      }
      for (const m of methods.filter((x) => x.active && !want.rates.some((r) => r.name === x.name))) {
        log.create(`switch OFF old rate "${m.name}" ($${m.rateProvider?.price?.amount ?? "?"}) in zone "${existing.zone.name}"`);
        toDeactivate.push(m.id);
      }
      if (create.length || update.length || toDeactivate.length)
        zonesToUpdate.push({
          id: existing.zone.id,
          methodDefinitionsToCreate: create,
          methodDefinitionsToUpdate: [...update, ...toDeactivate.splice(0).map((id) => ({ id, active: false }))],
        });
    }

    if (DRY_RUN || (!zonesToCreate.length && !zonesToUpdate.length)) continue;
    const r = await admin(
      `mutation($id: ID!, $profile: DeliveryProfileInput!) { deliveryProfileUpdate(id: $id, profile: $profile) { userErrors { field message } } }`,
      { id: profile.id, profile: { locationGroupsToUpdate: [{ id: group.locationGroup.id, zonesToCreate, zonesToUpdate }] } },
    );
    check(r.deliveryProfileUpdate, "deliveryProfileUpdate");
  }
  console.log("\nDone.");
} catch (e) {
  console.error(`\n❌ ${(e as Error).message}\n`);
  process.exit(1);
}
