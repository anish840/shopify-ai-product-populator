import { render } from "preact";
import { useState, useEffect } from "preact/hooks";
import 'dotenv/config';

/**
 * @typedef {Object} ShopifyProduct
 * @property {string} id
 * @property {string} title
 * @property {string} productType
 * @property {Array<{ image: { originalSrc: string } }>} media
 * @property {Array<string>} tags
 */

export default async function main() {
  render(<ActionExtension />, document.body);
}

function ActionExtension() {
  const {
    i18n, close, extension: { target }, data,  } = shopify;

  /** @type {ShopifyProduct | undefined} */
  const product = /** @type {ShopifyProduct | undefined} */ (data.selected?.[0]);

  const [productTitle, setProductTitle] = useState(product?.title || "");
  const [loading, setLoading] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  useEffect(() => {
    setProductTitle(product?.title || "");
  }, [product]);

  // -------------------------------
  // Update Product via GraphQL
  // -------------------------------
  const updateProduct = async (productId, fields) => {
    if (!productId) return;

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
        title: fields.title,
        descriptionHtml: fields.descriptionHtml,
        productType: fields.productType,
        tags: fields.tags,
        seo: {
          title: fields.seoTitle,
          description: fields.seoDescription,
        },
      },
    };

    const res = await fetch("/admin/api/2025-10/graphql.json", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: mutation, variables }),
    });

    return await res.json();
  };

  // -------------------------------
  // Auto-populate Product Handler
  // -------------------------------
  const populateProductInfo = async () => {
    if (!product) return;

    setLoading(true);
    setToastVisible(false);

    try {
      const productId = product.id;
      const imageUrl = product.media?.[0]?.image?.originalSrc;
      const category = product.productType;

      if (!productId || !imageUrl || !category) {
        setToastMessage("Product ID, image, or category is missing.");
        setToastVisible(true);
        setLoading(false);
        return;
      }

      // Call workflow API
      // Call workflow API using environment variables
const workflowUrl = import.meta.env.VITE_WORKFLOW_URL;
const workflowKey = import.meta.env.VITE_WORKFLOW_KEY;

const response = await fetch(workflowUrl, {
  method: "POST",
  headers: {
    "X-N8N-Workflow-Key": workflowKey,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    categories: [{ full_name: category }],
    image_url: imageUrl,
  }),
});


      if (!response.ok) {
        const text = await response.text();
        console.error("Webhook error:", response.status, text);
        setToastMessage("Backend API error. Check console.");
        setToastVisible(true);
        setLoading(false);
        return;
      }

      const output = (await response.json())?.output;

      if (!output) {
        setToastMessage("No output from backend API.");
        setToastVisible(true);
        setLoading(false);
        return;
      }

      // Update Shopify product fields
      const updateResult = await updateProduct(productId, {
        title: output.name || "",
        descriptionHtml: output.description || "",
        productType: output.product_type || "",
        tags: output.tags || [],
        seoTitle: output.seo_title || "",
        seoDescription: output.seo_description || "",
      });

      if (updateResult?.data?.productUpdate?.userErrors?.length > 0) {
        console.error(
          "GraphQL errors:",
          updateResult.data.productUpdate.userErrors
        );
        setToastMessage("Failed to update product. Check console.");
        setToastVisible(true);
      } else {
        setProductTitle(output.name || "");
        setToastMessage("Product info updated! You can Save/Discard now.");
        setToastVisible(true);
      }
    } catch (err) {
      console.error(err);
      setToastMessage("Failed to auto-populate product info. Check console.");
      setToastVisible(true);
    } finally {
      setLoading(false);
      setTimeout(() => setToastVisible(false), 5000);
    }
  };

  // -------------------------------
  // UI
  // -------------------------------
  return (
    <s-admin-action>
      <s-stack direction="block">
        <s-text type="strong">
          {i18n.translate("welcome")}
        </s-text>

        <s-text>Current product: {productTitle}</s-text>

        {toastVisible && (
          <s-text type="strong" 
// @ts-ignore
          style="color: var(--p-color-success)">
            {toastMessage}
          </s-text>
        )}
      </s-stack>

      <s-button
        slot="primary-action"
        onClick={populateProductInfo}
        disabled={loading}
      >
        {loading ? "Populating..." : "Auto-populate / Regenerate"}
      </s-button>

      <s-button slot="secondary-actions" onClick={() => close()}>
        Close
      </s-button>
    </s-admin-action>
  );
}
