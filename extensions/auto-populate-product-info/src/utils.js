// -----------------------------------------------------
// 1️⃣ FETCH FULL PRODUCT INFO (Admin GraphQL Call)
// -----------------------------------------------------
export async function fetchFullProductInfo(productId) {
  const query = `
    query GetProductInfo($id: ID!) {
      product(id: $id) {
        id
        title
        featuredImage { 
          url
        }
        category { 
          name
        }
      }
    }
  `;

  const response = await fetch("/admin/api/2025-10/graphql.json", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables: { id: productId } }),
  });

  const result = await response.json();

  if (result.errors) {
    console.error("❌ GraphQL Error:", result.errors);
    throw new Error("GraphQL query failed: Failed to fetch image/category.");
  }

  return result.data?.product || null;
}

// -----------------------------------------------------
// 2️⃣ BACKEND (n8n) API CALL (via App Proxy)
// -----------------------------------------------------
export async function getAutoPopulatedData(product) {
  if (!product?.id) {
    throw new Error("Product ID missing");
  }

  // Step 1: Fetch full product info
  const fullProduct = await fetchFullProductInfo(product.id);

  // Step 2: Extract required fields
  const imageUrl = fullProduct?.featuredImage?.url || null;
  const category = fullProduct?.category?.name || null;

  console.log("📸 Extracted Image URL:", imageUrl || "(Empty)");
  console.log("🏷 Extracted Category:", category || "(Empty)");

  const requestBody = {
    categories: category ? [{ full_name: category }] : [],
    image_url: imageUrl,
  };

  console.log("📦 JSON Body Sent to Proxy:", JSON.stringify(requestBody));

  // Step 3: Call Shopify App Proxy → forwards to backend
  const response = await fetch("/apps/testapp-4715/auto-populate-product-info", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    const raw = await response.text();
    console.error("Backend Error Response:", response.status, raw);
    throw new Error(`App Proxy returned ${response.status} (${response.statusText}). Raw response: ${raw}`);
  }

  const json = await response.json();
  console.log("✅ Backend JSON:", json);

  return json?.output || null;
}

// -----------------------------------------------------
// 3️⃣ SHOPIFY GRAPHQL PRODUCT UPDATE
// -----------------------------------------------------
export async function updateProductOnShopify(productId, fields) {
  const mutation = `
    mutation productUpdate($input: ProductInput!) {
      productUpdate(input: $input) {
        product {
          id
          title
          descriptionHtml
          productType
          tags
          seo {
            title
            description
          }
        }
        userErrors {
          field
          message
        }
      }
    }
  `;

  const variables = {
    input: {
      id: productId,
      title: fields.name || fields.title || "",
      descriptionHtml: fields.description || "",
      productType: fields.product_type || "",
      tags: fields.tags || [],
      seo: {
        title: fields.seo_title || "",
        description: fields.seo_description || "",
      },
    },
  };

  const response = await fetch("/admin/api/2025-10/graphql.json", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query: mutation, variables }),
  });

  const result = await response.json();
  console.log("🛠 Shopify Update Response:", result);

  if (result.errors) {
    console.error("❌ GraphQL Errors:", result.errors);
    throw new Error("GraphQL mutation failed");
  }

  return result.data?.productUpdate || null;
}
