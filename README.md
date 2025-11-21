# Shopify Admin AI Product Populator

A Shopify Admin App extension that auto-populates product information (title, description, tags, product type, SEO fields) using an AI backend API.

---

## Features

* Generate product **title**, **description**, **tags**, **product type**, and **SEO fields** automatically.
* Uses the first product image and category to generate content.
* Maintains Shopify’s default **Save/Discard** workflow.
* Easy to use on any product page in Shopify Admin.

---

## Setup

1. Install dependencies:

```bash
npm install
```

2. Start development server:

```bash
npm run dev
```

3. Open a product page in Shopify Admin and use the extension.

---

## Backend API

Calls a webhook to generate product data:

```
POST https://workflow.91social.net/webhook/<workflow-id>
Headers:
  X-N8N-Workflow-Key: <your-key>
  Content-Type: application/json
Body:
{
  "categories": [{ "full_name": "<Product Category>" }],
  "image_url": "<Product Image URL>"
}
```

> Returns title, description, tags, product type, and SEO info.

---

## Notes

* Keep sensitive info in a `.env` file.
* Warning about missing product ID, image, or category may appear; can be fixed with more time.
