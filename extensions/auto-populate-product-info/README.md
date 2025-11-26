🛍️ Shopify AI Product Populator Extension-

This repository contains the source code for a Shopify Admin Action Extension designed to automatically generate or update product information (Title, Description, SEO data, and Tags) using an external AI backend service (via an n8n webhook).

🌟 Features-

One-Click Auto-Population: Allows merchants to quickly generate or regenerate product details directly from the Shopify Product Admin page.
Image-Based Generation: Sends the product's primary image URL and Product Type (Category) to the AI backend.
GraphQL Integration: Uses Shopify's Admin GraphQL API to securely update product data.
Robust Error Handling: Provides clear messages for network errors, API rejection, and internal backend failures.

⚙️ Technical Details & Setup
## 1. Project Structure

| File Name                | Description                                                                    |
|--------------------------|--------------------------------------------------------------------------------|
| `RoleActionExtension.jsx` | Main Preact component. Handles UI, state management, and user interaction.    |
| `utils.js`                | Contains utility functions for backend API calls and Shopify GraphQL updates. |


## 2. Backend API Configuration

| Detail             | Value                                                            | Location  | Notes                                      |
|--------------------|------------------------------------------------------------------|-----------|--------------------------------------------|
| Webhook Endpoint   | `https://workflow.91social.net/webhook/...`                      | `utils.js` | **CRITICAL:** This URL must be live.       |
| API Key Header     | `X-N8N-Workflow-Key`                                             | `utils.js` | Used for securing the webhook request.     |


## 3. Data Flow

  1.  User clicks "Auto-populate" in the Shopify Admin.

  2. ActionExtension.jsx retrieves the product.id, product.productType (category), and product.media[0].image.originalSrc (image URL).

  3. utils.js calls the external n8n webhook with the JSON payload.

  4. The n8n workflow processes the image/category using AI.

  5. utils.js receives the generated data (title, descriptionHtml, tags, seo).

  6. utils.js calls the Shopify Admin GraphQL API (productUpdate mutation) to save the new information.



## 4. Running the App (Development Mode)

Follow these steps to run the Shopify app locally:

### **Step 1 — Navigate to your Shopify App Folder**
```bash
cd testapp

### **Step 2 — Install Dependencies**
npm install

### **Step 3 — Start the Shopify Development Server**
shopify app dev
