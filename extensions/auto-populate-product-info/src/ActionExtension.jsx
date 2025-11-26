import { render } from "preact";
import { useEffect, useState } from "preact/hooks";
import { getAutoPopulatedData, updateProductOnShopify } from "./utils";

/**
 * @typedef {Object} ShopifyProduct
 * @property {string} id
 * @property {string} title
 * @property {string} productType
 * @property {Array<{ image: { originalSrc: string } }>} media
 * @property {Array<string>} tags
 */

export default async () => {
  render(<Extension />, document.body);
};

function Extension() {
  const {
    i18n,
    close,
    extension: { target },
    data,
  } = shopify;

  const product = /** @type {ShopifyProduct | undefined} */ (data.selected?.[0]);

  // 💡 Verification Log 1: Check initial product data
  console.log("✅ Extension loaded. Product ID:", product?.id);
  console.log("✅ Extension loaded. Product Title:", product?.title);

  const [productTitle, setProductTitle] = useState(product?.title || "");
  const [loading, setLoading] = useState(false);

  const [toastVisible, setToastVisible] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    setProductTitle(product?.title || "");
  }, [product]);

  // ---------------------------------------------------
  // HANDLE AUTO POPULATE
  // ---------------------------------------------------
  const handlePopulate = async () => {
    if (!product?.id) {
      setErrorMsg("Product ID missing — cannot update.");
      return;
    }

    setLoading(true);
    setErrorMsg("");

    try {
      // ---- Call backend (in utils.js) ----
      const aiData = await getAutoPopulatedData(product);
      if (!aiData) {
        setErrorMsg("Backend returned no data.");
        return;
      }

      // ---- Shopify update ----
      const updateResult = await updateProductOnShopify(product.id, aiData);

      if (updateResult?.data?.productUpdate?.userErrors?.length > 0) {
        console.error("Shopify GraphQL Errors:", updateResult.data.productUpdate.userErrors);
        setErrorMsg("Shopify rejected update. Check console for error details.");
        return;
      }

      // ---- Show success ----
      setProductTitle(aiData.name || aiData.title || "");
      setToastVisible(true);
      setTimeout(() => setToastVisible(false), 3200);

    } catch (err) {
      console.error("Populate Error:", err);
      
      // Improved error message to guide the user to the 500 issue
      if (err.message.includes("500")) {
        setErrorMsg(`Backend Error: ${err.message}. The n8n workflow failed internally.`);
      } else if (err.message.includes("Failed to fetch")) {
        setErrorMsg("Network/CORS Error: Could not reach the backend webhook.");
      } else {
        setErrorMsg(err.message || "Failed to auto-populate product info.");
      }
    }

    setLoading(false);
  };

  return (
    <s-admin-action>
      <s-stack direction="block">
        <s-text type="strong">{i18n.translate("welcome", { target })}</s-text>
        <s-text>Current product: {productTitle}</s-text>

        {toastVisible && (
          <s-text type="success">
            Product info updated! Save or Discard to apply changes.
          </s-text>
        )}

        {errorMsg && (
          <s-text type="critical">
            {errorMsg}
          </s-text>
        )}
      </s-stack>

      <s-button
        slot="primary-action"
        onClick={handlePopulate}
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