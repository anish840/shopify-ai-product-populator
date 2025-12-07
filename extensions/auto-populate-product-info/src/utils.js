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
    body: JSON.stringify({
      query,
      variables: { id: productId },
    }),
  });

  const result = await response.json();

  if (result.errors) {
    console.error("❌ GraphQL Error:", result.errors);
    throw new Error("GraphQL query failed");
  }

  return result.data.product;
}

/**
 * Call backend through Shopify App Proxy to auto-populate product data
 * @param {Object} product - Shopify product object
 * @returns {Promise<Object|null>} AI-generated product data
 */
export async function getAutoPopulatedData(product) {
  if (!product?.id) {
    throw new Error("Product ID missing");
  }

  // Fetch full product details using the corrected GraphQL query
  const fullProduct = await fetchFullProductInfo(product.id);

  // Extract fields safely
  const imageUrl = fullProduct?.featuredImage?.url || null;
  const category = fullProduct?.category?.name || null;

  console.log("📸 Extracted Image URL:", imageUrl ? "Fetched URL" : "NULL");
  console.log("🏷 Extracted Category:", category ? category : "NULL");

  const requestBody = {
    categories: category ? [{ full_name: category }] : [],
    image_url: imageUrl,
  };

  // Ensure App Proxy URL is case-sensitive
  const response = await fetch("/apps/testapp-4715/auto-populate-product-info", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    const raw = await response.text();
    throw new Error(`Backend returned ${response.status}: ${raw}`);
  }

  const json = await response.json();
  return json.output || null;
}



//  SHOPIFY PRODUCT UPDATE 

export async function updateProductOnShopify(productId, fields) {
  const mutation = `
    mutation productUpdate($input: ProductInput!) {
      productUpdate(input: $input) {
        product {
          id
          title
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

  // Execute request
  const response = await fetch("/admin/api/2025-10/graphql.json", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query: mutation, variables }),
  });


  const result = await response.json();


  if (result.errors) {
    console.error("❌ GraphQL Errors:", result.errors);
    throw new Error("GraphQL mutation failed");
  }

  return result;
}
