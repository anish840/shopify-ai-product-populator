// -----------------------------------------------------
// BACKEND (n8n) API CALL
// -----------------------------------------------------
export async function getAutoPopulatedData(product) {
  const imageUrl =
    Array.isArray(product?.media) && product.media.length > 0
      ? product.media[0]?.image?.originalSrc || ""
      : "";

  const category = product?.productType || "";

  // 💡 Verification Log 2 & 3: Check extracted values and JSON body
  console.log("✅ Backend Call Prep: Extracted Image URL:", imageUrl || "(Empty - Missing Image on Product)");
  console.log("✅ Backend Call Prep: Extracted Category:", category || "(Empty - Missing Product Type)");

  const requestBody = {
    categories: [{ full_name: category }],
    image_url: imageUrl,
  };
  
  console.log("✅ Backend Call Prep: JSON Body Sent:", JSON.stringify(requestBody));

  const response = await fetch(
    "https://workflow.91social.net/webhook/9490a570-1398-4a12-8275-12e568b7d1bd",
    {
      method: "POST",
      headers: {
        "X-N8N-Workflow-Key": "adkjfh3478fyidhjfjk340958jtoi",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody),
    }
  );

  // CRITICAL FIX: Throw error if status is not 2xx
  if (!response.ok) {
    const raw = await response.text();
    console.error("Backend Error Response:", response.status, raw);
    // Throw a specific error that the ActionExtension can catch
    throw new Error(`Backend returned ${response.status} (${response.statusText}). Raw response: ${raw}`);
  }

  const json = await response.json();
  console.log("Backend JSON:", json);

  return json?.output || null;
}

// -----------------------------------------------------
// SHOPIFY GRAPHQL PRODUCT UPDATE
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

  const res = await fetch("/admin/api/2025-10/graphql.json", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query: mutation, variables }),
  });

  const json = await res.json();
  console.log("Shopify Update Response:", json);

  return json;
}