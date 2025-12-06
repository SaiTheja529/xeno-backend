// src/controllers/shopifyController.js
const axios = require('axios');
const prisma = require('../prisma');

const SHOPIFY_API_VERSION = '2024-01'; // can be updated if needed

// Helper: get Shopify store row for tenant
async function getShopifyStoreForTenant(tenantId) {
  return prisma.shopifyStore.findFirst({
    where: { tenantId },
  });
}

// POST /api/shopify/connect
// body: { shopDomain, accessToken }
async function connectShopify(req, res) {
  try {
    const { tenantId } = req.user;
    const { shopDomain, accessToken } = req.body;

    if (!shopDomain || !accessToken) {
      return res
        .status(400)
        .json({ message: 'shopDomain and accessToken are required' });
    }

    // Enforce uniqueness on shopDomain; keep a single store per tenant.
    const existingByDomain = await prisma.shopifyStore.findUnique({
      where: { shopDomain },
    });
    const existingByTenant = await prisma.shopifyStore.findFirst({
      where: { tenantId },
    });

    let store;
    if (existingByDomain) {
      // Reassign the domain to this tenant and update token.
      store = await prisma.shopifyStore.update({
        where: { shopDomain },
        data: { tenantId, accessToken },
      });

      // If this tenant already had another store row, remove it to keep a single store.
      if (existingByTenant && existingByTenant.id !== store.id) {
        await prisma.shopifyStore.delete({ where: { id: existingByTenant.id } });
      }
    } else if (existingByTenant) {
      store = await prisma.shopifyStore.update({
        where: { id: existingByTenant.id },
        data: { shopDomain, accessToken },
      });
    } else {
      store = await prisma.shopifyStore.create({
        data: {
          tenantId,
          shopDomain,
          accessToken,
        },
      });
    }

    res.json({
      message: 'Shopify store connected successfully',
      shopifyStore: {
        id: store.id,
        shopDomain: store.shopDomain,
        createdAt: store.createdAt,
      },
    });
  } catch (error) {
    console.error('connectShopify error:', error);
    res
      .status(500)
      .json({ message: 'Failed to connect Shopify store', error: error.message });
  }
}

function createShopifyClient(store) {
  const baseURL = `https://${store.shopDomain}/admin/api/${SHOPIFY_API_VERSION}`;
  return axios.create({
    baseURL,
    headers: {
      'X-Shopify-Access-Token': store.accessToken,
      'Content-Type': 'application/json',
    },
  });
}

// POST /api/shopify/sync
// Fetch customers/products/orders from Shopify and upsert into DB
async function syncShopifyData(req, res) {
  try {
    const { tenantId } = req.user;

    const store = await getShopifyStoreForTenant(tenantId);
    if (!store) {
      return res
        .status(400)
        .json({ message: 'No Shopify store connected for this tenant' });
    }

    const client = createShopifyClient(store);

    // 1) Customers
    const customersResp = await client.get('/customers.json', {
      params: { limit: 250 },
    });
    const customers = customersResp.data.customers || [];

    // 2) Products
    const productsResp = await client.get('/products.json', {
      params: { limit: 250 },
    });
    const products = productsResp.data.products || [];

    // 3) Orders
    const ordersResp = await client.get('/orders.json', {
      params: { limit: 250, status: 'any' },
    });
    const orders = ordersResp.data.orders || [];

    let customerUpserts = 0;
    let productUpserts = 0;
    let orderUpserts = 0;
    let orderItemsUpserts = 0;

    // --- Upsert CUSTOMERS ---
    for (const c of customers) {
      const shopifyId = String(c.id);

      const existing = await prisma.customer.findFirst({
        where: { tenantId, shopifyId },
      });

      if (existing) {
        await prisma.customer.update({
          where: { id: existing.id },
          data: {
            email: c.email,
            firstName: c.first_name,
            lastName: c.last_name,
            phone: c.phone,
          },
        });
      } else {
        await prisma.customer.create({
          data: {
            tenantId,
            shopifyId,
            email: c.email,
            firstName: c.first_name,
            lastName: c.last_name,
            phone: c.phone,
          },
        });
      }

      customerUpserts++;
    }

    // --- Upsert PRODUCTS ---
    for (const p of products) {
      const shopifyId = String(p.id);
      const mainVariant = p.variants && p.variants[0];
      const price = mainVariant ? parseFloat(mainVariant.price) : 0;

      const existing = await prisma.product.findFirst({
        where: { tenantId, shopifyId },
      });

      if (existing) {
        await prisma.product.update({
          where: { id: existing.id },
          data: {
            name: p.title,
            price,
            sku: mainVariant ? mainVariant.sku : null,
          },
        });
      } else {
        await prisma.product.create({
          data: {
            tenantId,
            shopifyId,
            name: p.title,
            price,
            sku: mainVariant ? mainVariant.sku : null,
          },
        });
      }

      productUpserts++;
    }

    // --- Upsert ORDERS + ORDER ITEMS ---
    for (const o of orders) {
      const shopifyOrderId = String(o.id);
      const totalAmount = parseFloat(o.total_price || '0');
      const status = o.financial_status || 'pending';

      // find customer by Shopify customer ID (if present)
      let customerId = null;
      if (o.customer && o.customer.id) {
        const shopifyCustomerId = String(o.customer.id);
        const customer = await prisma.customer.findFirst({
          where: { tenantId, shopifyId: shopifyCustomerId },
        });
        if (customer) customerId = customer.id;
      }

      const existingOrder = await prisma.order.findFirst({
        where: { tenantId, shopifyId: shopifyOrderId },
      });

      let dbOrder;
      if (existingOrder) {
        dbOrder = await prisma.order.update({
          where: { id: existingOrder.id },
          data: {
            customerId,
            totalAmount,
            status,
          },
        });

        // Clear old items, we'll recreate (simple approach)
        await prisma.orderItem.deleteMany({
          where: { orderId: dbOrder.id },
        });
      } else {
        dbOrder = await prisma.order.create({
          data: {
            tenantId,
            shopifyId: shopifyOrderId,
            customerId,
            totalAmount,
            status,
          },
        });
      }

      orderUpserts++;

      // Create items
      for (const li of o.line_items || []) {
        const productShopifyId = li.product_id ? String(li.product_id) : null;
        if (!productShopifyId) continue; // skip if no associated product

        const product = await prisma.product.findFirst({
          where: { tenantId, shopifyId: productShopifyId },
        });

        if (!product) continue; // skip if we somehow didn't sync this product

        const unitPrice = parseFloat(li.price || '0');
        const quantity = li.quantity || 1;

        await prisma.orderItem.create({
          data: {
            orderId: dbOrder.id,
            productId: product.id,
            quantity,
            unitPrice,
          },
        });

        orderItemsUpserts++;
      }
    }

    res.json({
      message: 'Shopify data synced successfully',
      stats: {
        customerUpserts,
        productUpserts,
        orderUpserts,
        orderItemsUpserts,
      },
    });
  } catch (error) {
    console.error('syncShopifyData error:', error.response?.data || error);
    res.status(500).json({
      message: 'Failed to sync Shopify data',
      error: error.message,
      details: error.response?.data || null,
    });
  }
}


module.exports = {
  connectShopify,
  syncShopifyData,
};
