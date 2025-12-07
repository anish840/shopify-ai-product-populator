// @ts-check
import { join } from "path";
import { readFileSync } from "fs";
import express from "express";
import serveStatic from "serve-static";

import shopify from "./shopify.js";
import productCreator from "./product-creator.js";
import PrivacyWebhookHandlers from "./privacy.js";

const PORT = parseInt(
  process.env.BACKEND_PORT || process.env.PORT || "3000",
  10
);

const STATIC_PATH =
  process.env.NODE_ENV === "production"
    ? `${process.cwd()}/frontend/dist`
    : `${process.cwd()}/frontend/`;

const app = express();

// Shopify OAuth and Webhooks
app.get(shopify.config.auth.path, shopify.auth.begin());
app.get(
  shopify.config.auth.callbackPath,
  shopify.auth.callback(),
  shopify.redirectToShopifyOrAppRoot()
);
app.post(
  shopify.config.webhooks.path,
  shopify.processWebhooks({ webhookHandlers: PrivacyWebhookHandlers })
);

// API authentication
app.use("/api/*", shopify.validateAuthenticatedSession());

// JSON middleware
app.use(express.json());


// --------------------------------------------------------------
// ⭐ MUST BE HERE ABOVE THE CATCH-ALL ROUTE ⭐
// SHOPIFY PROXY ROUTE FOR AUTO-POPULATE
// --------------------------------------------------------------
app.post("/apps/testapp-4715/auto-populate-product-info", async (req, res) => {
  try {
    const body = req.body;
    console.log("🔥 Proxy received:", body);

    const n8nResponse = await fetch("https://workflow.91social.net/webhook/9490a570-1398-4a12-8275-12e568b7d1bd", {
      method: "POST",
      headers: {
        "X-N8N-Workflow-Key": "adkjfh3478fyidhjfjk340958jtoi",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    const raw = await n8nResponse.text();

    let json;
    try {
      json = JSON.parse(raw);
    } catch {
      console.error("Invalid JSON from n8n:", raw);
      return res.status(500).send("N8N returned invalid JSON");
    }

    console.log("🔥 Returned to extension:", json);
    res.json(json);

  } catch (err) {
    console.error("❌ Proxy Error:", err);
    res.status(500).send("Proxy failed → Could not reach n8n");
  }
});


// Example API routes
app.get("/api/products/count", async (_req, res) => {
  const client = new shopify.api.clients.Graphql({
    session: res.locals.shopify.session,
  });

  const countData = await client.request(`
    query shopifyProductCount {
      productsCount {
        count
      }
    }
  `);

  res.status(200).send({ count: countData.data.productsCount.count });
});

app.post("/api/products", async (_req, res) => {
  let status = 200;
  let error = null;

  try {
    await productCreator(res.locals.shopify.session);
  } catch (e) {
    console.log(`Failed to process products/create: ${e.message}`);
    status = 500;
    error = e.message;
  }
  res.status(status).send({ success: status === 200, error });
});

app.use(shopify.cspHeaders());
app.use(serveStatic(STATIC_PATH, { index: false }));


// --------------------------------------------------------------
// MUST ALWAYS BE LAST
// --------------------------------------------------------------
app.use("/*", shopify.ensureInstalledOnShop(), async (_req, res, _next) => {
  return res
    .status(200)
    .set("Content-Type", "text/html")
    .send(
      readFileSync(join(STATIC_PATH, "index.html"))
        .toString()
        .replace("%VITE_SHOPIFY_API_KEY%", process.env.SHOPIFY_API_KEY || "")
    );
});

app.listen(PORT);
