// Agent driver for the pisos-valencia monorepo. Not part of the product —
// this is the harness the run-pisos-app skill uses to build, launch, and
// exercise the real running app (API + browser UI) end to end.
//
// Usage (from repo root):
//   node .claude/skills/run-pisos-app/driver.mjs [--skip-build] [--port 4310]
//
// Exits 0 if every check passes, 1 otherwise. Screenshots land in
// .claude/skills/run-pisos-app/screenshots/.

import { spawn } from "node:child_process";
import { mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";

const skillDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(skillDir, "..", "..", "..");
const screenshotsDir = join(skillDir, "screenshots");

const args = process.argv.slice(2);
const skipBuild = args.includes("--skip-build");
const portFlagIndex = args.indexOf("--port");
const PORT = portFlagIndex !== -1 ? args[portFlagIndex + 1] : "4310";
const BASE_URL = `http://localhost:${PORT}`;

let failures = 0;

function log(msg) {
  console.log(msg);
}

function ok(label) {
  log(`  ✓ ${label}`);
}

function fail(label, detail) {
  failures++;
  log(`  ✗ ${label}${detail ? ` — ${detail}` : ""}`);
}

function run(cmd, cmdArgs, opts = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, cmdArgs, {
      stdio: "inherit",
      shell: process.platform === "win32",
      ...opts,
    });
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${cmd} ${cmdArgs.join(" ")} exited with code ${code}`));
    });
    child.on("error", reject);
  });
}

async function waitForHealth(timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${BASE_URL}/health`);
      if (res.ok) return true;
    } catch {
      // server not up yet
    }
    await sleep(300);
  }
  return false;
}

// Registers a throwaway user and returns headers carrying its session cookie,
// since raw fetch() does not persist cookies like a browser would.
async function registerUser(label) {
  const email = `driver-${label}-${Date.now()}@example.com`;
  const res = await fetch(`${BASE_URL}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: "supersecreta", displayName: `Driver ${label}` }),
  });
  const cookie = (res.headers.get("set-cookie") ?? "").split(";")[0];
  return { status: res.status, headers: { "Content-Type": "application/json", Cookie: cookie } };
}

async function apiSmokeTest() {
  log("\n[API] curl-equivalent smoke test against the real server");

  const userA = await registerUser("a");
  userA.status === 201
    ? ok("POST /api/auth/register creates a user and returns a session cookie")
    : fail("POST /api/auth/register", `expected 201, got ${userA.status}`);

  const meRes = await fetch(`${BASE_URL}/api/auth/me`, { headers: userA.headers });
  meRes.status === 200
    ? ok("GET /api/auth/me returns the authenticated user")
    : fail("GET /api/auth/me", `expected 200, got ${meRes.status}`);

  const unauthRes = await fetch(`${BASE_URL}/api/zones`);
  unauthRes.status === 401
    ? ok("GET /api/zones without a session is rejected (401)")
    : fail("GET /api/zones unauthenticated", `expected 401, got ${unauthRes.status}`);

  const zones = await fetch(`${BASE_URL}/api/zones`, { headers: userA.headers }).then((r) => r.json());
  Array.isArray(zones) && zones.length === 16
    ? ok("GET /api/zones returns the 16 seeded zones of València")
    : fail("GET /api/zones", `expected 16 zones, got ${Array.isArray(zones) ? zones.length : typeof zones}`);
  const russafa = zones.find((z) => z.slug === "russafa");
  russafa?.saleRefPriceM2 > 0 && russafa?.rentRefPriceM2 > 0
    ? ok(`Russafa has reference prices (${russafa.saleRefPriceM2} €/m² venta, ${russafa.rentRefPriceM2} €/m²/mes alquiler)`)
    : fail("Zone reference prices", JSON.stringify(russafa));

  const detail = await fetch(`${BASE_URL}/api/zones/${russafa.id}`, { headers: userA.headers }).then((r) => r.json());
  detail.market && detail.market.venta === null
    ? ok("GET /api/zones/:id returns market stats (empty before any listing)")
    : fail("GET /api/zones/:id", JSON.stringify(detail.market));

  const rejected = await fetch(`${BASE_URL}/api/listings`, {
    method: "POST",
    headers: userA.headers,
    body: JSON.stringify({ zoneId: russafa.id, title: "", operation: "venta", price: 100000, areaM2: 80, rooms: 2, bathrooms: 1 }),
  });
  rejected.status === 400
    ? ok("POST /api/listings with an empty title is rejected (400)")
    : fail("POST empty title", `expected 400, got ${rejected.status}`);

  // Price chosen to sit exactly on the zone reference -> verdict "en_mercado".
  const fair = await fetch(`${BASE_URL}/api/listings`, {
    method: "POST",
    headers: userA.headers,
    body: JSON.stringify({
      zoneId: russafa.id,
      title: "Piso del driver a precio de zona",
      operation: "venta",
      price: russafa.saleRefPriceM2 * 80,
      areaM2: 80,
      rooms: 3,
      bathrooms: 1,
      floor: 2,
    }),
  }).then((r) => r.json());
  fair.analysis?.verdict === "en_mercado" && fair.analysis?.deviationPct === 0
    ? ok(`POST /api/listings returns the price analysis (id ${fair.id}, en_mercado, 0%)`)
    : fail("POST fair listing", JSON.stringify(fair.analysis));

  const overpriced = await fetch(`${BASE_URL}/api/listings`, {
    method: "POST",
    headers: userA.headers,
    body: JSON.stringify({
      zoneId: russafa.id,
      title: "Piso del driver sobrevalorado",
      operation: "venta",
      price: russafa.saleRefPriceM2 * 80 * 1.5,
      areaM2: 80,
      rooms: 3,
      bathrooms: 2,
    }),
  }).then((r) => r.json());
  overpriced.analysis?.verdict === "muy_por_encima"
    ? ok(`An overpriced listing is flagged muy_por_encima (+${overpriced.analysis.deviationPct}%)`)
    : fail("POST overpriced listing", JSON.stringify(overpriced.analysis));

  const filtered = await fetch(
    `${BASE_URL}/api/listings?zoneId=${russafa.id}&operation=venta&minPrice=${russafa.saleRefPriceM2 * 80 + 1}`,
    { headers: userA.headers },
  ).then((r) => r.json());
  Array.isArray(filtered) && filtered.length === 1 && filtered[0].id === overpriced.id
    ? ok("GET /api/listings honors zoneId/operation/minPrice filters")
    : fail("GET /api/listings filters", JSON.stringify(filtered.map?.((l) => l.id)));

  const pageRes = await fetch(`${BASE_URL}/api/listings?zoneId=${russafa.id}&limit=1&offset=0`, {
    headers: userA.headers,
  });
  const pageItems = await pageRes.json();
  pageItems.length === 1 && pageRes.headers.get("x-total-count") === "2"
    ? ok("GET /api/listings honors limit/offset and reports the total in X-Total-Count")
    : fail(
        "Pagination",
        `items=${Array.isArray(pageItems) ? pageItems.length : "?"}, total=${pageRes.headers.get("x-total-count")}`,
      );

  const mineRes = await fetch(`${BASE_URL}/api/listings?mine=true`, { headers: userA.headers }).then((r) => r.json());
  Array.isArray(mineRes) && mineRes.length === 2 && mineRes.every((l) => l.ownerName === "Driver a")
    ? ok("GET /api/listings?mine=true returns only the caller's listings")
    : fail("mine=true filter", JSON.stringify(mineRes.map?.((l) => l.ownerName)));

  const detailAfter = await fetch(`${BASE_URL}/api/zones/${russafa.id}`, { headers: userA.headers }).then((r) => r.json());
  detailAfter.market.venta?.count === 2
    ? ok("Zone detail aggregates the real average price of its listings")
    : fail("Zone market stats", JSON.stringify(detailAfter.market));

  const patched = await fetch(`${BASE_URL}/api/listings/${overpriced.id}`, {
    method: "PATCH",
    headers: userA.headers,
    body: JSON.stringify({ price: russafa.saleRefPriceM2 * 80 }),
  }).then((r) => r.json());
  patched.analysis?.verdict === "en_mercado"
    ? ok("PATCH /api/listings/:id recomputes the price verdict")
    : fail("PATCH listing", JSON.stringify(patched.analysis));

  const userB = await registerUser("b");
  const crossPatch = await fetch(`${BASE_URL}/api/listings/${fair.id}`, {
    method: "PATCH",
    headers: userB.headers,
    body: JSON.stringify({ price: 1 }),
  });
  crossPatch.status === 404
    ? ok("PATCH on another user's listing returns a uniform 404 (never 403)")
    : fail("Cross-user PATCH", `expected 404, got ${crossPatch.status}`);

  const review = await fetch(`${BASE_URL}/api/zones/${russafa.id}/reviews`, {
    method: "POST",
    headers: userA.headers,
    body: JSON.stringify({ rating: 4, comment: "Opinión del driver: gran ambiente" }),
  }).then((r) => r.json());
  review.id && review.authorName === "Driver a"
    ? ok(`POST /api/zones/:id/reviews creates a review with the author name (id ${review.id})`)
    : fail("POST review", JSON.stringify(review));

  const dupReview = await fetch(`${BASE_URL}/api/zones/${russafa.id}/reviews`, {
    method: "POST",
    headers: userA.headers,
    body: JSON.stringify({ rating: 1, comment: "Segunda opinión" }),
  });
  dupReview.status === 409
    ? ok("A second review by the same user is rejected (409)")
    : fail("Duplicate review", `expected 409, got ${dupReview.status}`);

  const zonesAfter = await fetch(`${BASE_URL}/api/zones`, { headers: userA.headers }).then((r) => r.json());
  const russafaAfter = zonesAfter.find((z) => z.id === russafa.id);
  russafaAfter.avgRating === 4 && russafaAfter.reviewCount === 1
    ? ok("Zone list aggregates avgRating/reviewCount from reviews")
    : fail(
        "Zone rating aggregates",
        JSON.stringify({ avgRating: russafaAfter.avgRating, reviewCount: russafaAfter.reviewCount }),
      );

  const del = await fetch(`${BASE_URL}/api/listings/${fair.id}`, {
    method: "DELETE",
    headers: userA.headers,
  });
  del.status === 204
    ? ok("DELETE removes an own listing (204)")
    : fail("DELETE listing", `expected 204, got ${del.status}`);

  const notFound = await fetch(`${BASE_URL}/api/listings/999999`, { headers: userA.headers });
  notFound.status === 404
    ? ok("GET on an unknown listing returns 404")
    : fail("GET unknown listing", `expected 404, got ${notFound.status}`);
}

async function browserSmokeTest() {
  log("\n[Browser] driving the real UI with Playwright/Chromium");
  mkdirSync(screenshotsDir, { recursive: true });

  const { chromium } = await import("playwright");
  const browser = await chromium.launch();
  // Desktop viewport: the sidebar/main grid collapses below 700px.
  const page = await browser.newPage({ viewport: { width: 1100, height: 800 } });

  try {
    await page.goto(BASE_URL, { waitUntil: "networkidle" });
    const title = await page.title();
    title.includes("Pisos") ? ok(`Page loads, title = "${title}"`) : fail("Page title", title);
    await page.screenshot({ path: join(screenshotsDir, "01-login.png") });

    // Register a throwaway user through the actual form (not the API) so this
    // exercises the same path a real user would.
    await page.getByRole("button", { name: "¿No tienes cuenta? Regístrate" }).click();
    const email = `playwright-${Date.now()}@example.com`;
    await page.fill("#register-name", "Playwright");
    await page.fill("#register-email", email);
    await page.fill("#register-password", "supersecreta");
    await page.click('form[aria-label="Crear cuenta"] button[type=submit]');

    await page.locator(".zone-list").waitFor({ timeout: 5000 });
    ok("Registering through the real form logs in and renders the zone sidebar");
    await page.screenshot({ path: join(screenshotsDir, "02-logged-in.png") });

    // Selecting a zone opens the zone panel with reference prices + reviews.
    await page.locator(".zone-select", { hasText: "Russafa" }).click();
    await page.locator(".zone-panel").waitFor({ timeout: 5000 });
    const panelText = await page.locator(".zone-panel").innerText();
    panelText.includes("€/m²")
      ? ok("Zone panel shows the reference prices for the zone")
      : fail("Zone panel prices", panelText.slice(0, 120));
    await page.screenshot({ path: join(screenshotsDir, "03-zone-panel.png") });

    // Publish a listing through the real form; the card must render with a
    // price-verdict badge computed against the zone reference.
    await page.click("#toggle-publish");
    await page.locator("#listing-form").waitFor({ timeout: 5000 });
    await page.fill("#listing-title", "Piso añadido por Playwright");
    await page.selectOption("#listing-operation", "alquiler");
    await page.fill("#listing-price", "1100");
    await page.fill("#listing-area", "75");
    await page.fill("#listing-rooms", "2");
    await page.fill("#listing-bathrooms", "1");
    await page.click("#listing-form button[type=submit]");

    const card = page.locator(".listing", { hasText: "Piso añadido por Playwright" });
    await card.waitFor({ timeout: 5000 });
    await card.locator(".verdict-badge").waitFor({ timeout: 5000 });
    ok("Publishing through the form renders the listing card with a verdict badge");
    await card.locator(".listing-photo svg").waitFor({ timeout: 5000 });
    ok("The listing card renders its generated illustration");

    // "Ver más" opens the slide-in detail panel with the full record.
    await card.locator("button.details").click();
    const panel = page.locator(".listing-detail-panel");
    await panel.waitFor({ timeout: 5000 });
    // innerText reflects CSS text-transform (labels render uppercase) — compare case-insensitively.
    const detailText = (await panel.innerText()).toLowerCase();
    detailText.includes("anunciante") && detailText.includes("playwright") && detailText.includes("€/m²")
      ? ok("Detail panel shows the full listing info incl. the publisher name")
      : fail("Detail panel content", detailText.slice(0, 160));
    await page.screenshot({ path: join(screenshotsDir, "04b-listing-detail.png") });
    await page.click(".listing-detail-panel .close-panel");
    await panel.waitFor({ state: "detached", timeout: 5000 });
    ok("Detail panel closes with its close button");
    await page.screenshot({ path: join(screenshotsDir, "04-listing-published.png") });

    // The operation filter narrows the results live.
    await page.selectOption('select[aria-label="Operación"]', "venta");
    await card.waitFor({ state: "detached", timeout: 5000 });
    ok("Filtering by 'venta' hides the alquiler listing");
    await page.selectOption('select[aria-label="Operación"]', "");
    await card.waitFor({ timeout: 5000 });
    ok("Clearing the operation filter restores the listing");

    // Leave a review on the zone through the real form.
    await page.selectOption("#review-rating", "4");
    await page.fill("#review-comment", "Opinión escrita por Playwright");
    await page.click('form[aria-label="Opinar sobre la zona"] button[type=submit]');
    await page
      .locator(".review", { hasText: "Opinión escrita por Playwright" })
      .waitFor({ timeout: 5000 });
    ok("Submitting a review renders it in the zone panel");
    await page.screenshot({ path: join(screenshotsDir, "05-review-published.png") });

    // Delete the own listing from its card.
    await card.locator("button.delete").click();
    await card.waitFor({ state: "detached", timeout: 5000 });
    ok("Delete button removes the own listing from the results");
    await page.screenshot({ path: join(screenshotsDir, "06-after-delete.png") });

    // Back to the all-zones view.
    await page.locator(".zone-select", { hasText: "Todas las zonas" }).click();
    await page.locator("h1", { hasText: "Pisos en València" }).waitFor({ timeout: 5000 });
    ok("Selecting 'Todas las zonas' returns to the global search");
    await page.screenshot({ path: join(screenshotsDir, "07-all-zones.png") });
  } catch (err) {
    fail("Browser flow", err instanceof Error ? err.message : String(err));
    await page.screenshot({ path: join(screenshotsDir, "FAILURE.png") }).catch(() => {});
  } finally {
    await browser.close();
  }
}

async function main() {
  if (!skipBuild) {
    log(`[Build] npm run build (repo root: ${repoRoot})`);
    await run("npm", ["run", "build"], { cwd: repoRoot });
  } else {
    log("[Build] skipped (--skip-build)");
  }

  const distEntry = join(repoRoot, "server", "dist", "server.js");
  if (!existsSync(distEntry)) {
    throw new Error(`Expected build output at ${distEntry} — run without --skip-build first.`);
  }

  log(`\n[Server] starting on port ${PORT} (DB_PATH=:memory:)`);
  const server = spawn("node", [distEntry], {
    cwd: join(repoRoot, "server"),
    env: {
      ...process.env,
      PORT,
      DB_PATH: ":memory:",
      NODE_ENV: "production",
      LOG_LEVEL: "silent",
      // NODE_ENV=production enforces real values for these (env.ts rejects
      // the insecure defaults) — supply them here so the driver still
      // exercises a production-mode boot, not because the defaults are
      // unsafe for this throwaway smoke-test server itself.
      CORS_ORIGIN: `${BASE_URL}`,
      COOKIE_SECRET: "driver-smoke-test-cookie-secret-not-for-real-use",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let serverOutput = "";
  server.stdout.on("data", (d) => (serverOutput += d));
  server.stderr.on("data", (d) => (serverOutput += d));

  try {
    const healthy = await waitForHealth();
    if (!healthy) {
      throw new Error(`Server did not become healthy within timeout. Output so far:\n${serverOutput}`);
    }
    ok(`Server healthy at ${BASE_URL}/health`);

    await apiSmokeTest();
    await browserSmokeTest();
  } finally {
    server.kill();
  }

  log(`\n${failures === 0 ? "ALL CHECKS PASSED" : `${failures} CHECK(S) FAILED`}`);
  log(`Screenshots: ${screenshotsDir}`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error("\nDriver crashed:", err);
  process.exit(1);
});
