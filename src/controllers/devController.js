// src/controllers/devController.js
const prisma = require('../prisma');

// GET /api/dev/seed-sample-data
// Protected: uses req.user.tenantId
exports.seedSampleData = async (req, res) => {
  try {
    const { tenantId } = req.user;

    // Check if we already seeded (optional)
    const existingCustomers = await prisma.customer.count({
      where: { tenantId },
    });

    if (existingCustomers > 0) {
      return res.json({ message: 'Sample data already exists for this tenant' });
    }

    // 1) Create some customers
    const customers = await prisma.$transaction([
      prisma.customer.create({
        data: {
          email: 'rahul@example.com',
          firstName: 'Rahul',
          lastName: 'Sharma',
          tenantId,
        },
      }),
      prisma.customer.create({
        data: {
          email: 'aisha@example.com',
          firstName: 'Aisha',
          lastName: 'Khan',
          tenantId,
        },
      }),
      prisma.customer.create({
        data: {
          email: 'david@example.com',
          firstName: 'David',
          lastName: 'Lee',
          tenantId,
        },
      }),
    ]);

    // 2) Create some products
    const products = await prisma.$transaction([
      prisma.product.create({
        data: {
          name: 'T-Shirt',
          sku: 'TSHIRT-001',
          price: 499,
          tenantId,
        },
      }),
      prisma.product.create({
        data: {
          name: 'Jeans',
          sku: 'JEANS-001',
          price: 1499,
          tenantId,
        },
      }),
      prisma.product.create({
        data: {
          name: 'Sneakers',
          sku: 'SHOES-001',
          price: 2499,
          tenantId,
        },
      }),
    ]);

    // Helper references
    const [rahul, aisha, david] = customers;
    const [tshirt, jeans, sneakers] = products;

    // 3) Create orders + items
    const orders = [];

    // Rahul - 3 orders
    orders.push(
      await prisma.order.create({
        data: {
          customerId: rahul.id,
          tenantId,
          totalAmount: 499 + 1499,
          status: 'completed',
          items: {
            create: [
              { productId: tshirt.id, quantity: 1, unitPrice: tshirt.price },
              { productId: jeans.id, quantity: 1, unitPrice: jeans.price },
            ],
          },
        },
      })
    );

    orders.push(
      await prisma.order.create({
        data: {
          customerId: rahul.id,
          tenantId,
          totalAmount: 2499,
          status: 'completed',
          items: {
            create: [
              { productId: sneakers.id, quantity: 1, unitPrice: sneakers.price },
            ],
          },
        },
      })
    );

    orders.push(
      await prisma.order.create({
        data: {
          customerId: rahul.id,
          tenantId,
          totalAmount: 499,
          status: 'completed',
          items: {
            create: [
              { productId: tshirt.id, quantity: 1, unitPrice: tshirt.price },
            ],
          },
        },
      })
    );

    // Aisha - 2 orders
    orders.push(
      await prisma.order.create({
        data: {
          customerId: aisha.id,
          tenantId,
          totalAmount: 1499,
          status: 'completed',
          items: {
            create: [
              { productId: jeans.id, quantity: 1, unitPrice: jeans.price },
            ],
          },
        },
      })
    );

    orders.push(
      await prisma.order.create({
        data: {
          customerId: aisha.id,
          tenantId,
          totalAmount: 2499 + 499,
          status: 'completed',
          items: {
            create: [
              { productId: sneakers.id, quantity: 1, unitPrice: sneakers.price },
              { productId: tshirt.id, quantity: 1, unitPrice: tshirt.price },
            ],
          },
        },
      })
    );

    // David - 1 order
    orders.push(
      await prisma.order.create({
        data: {
          customerId: david.id,
          tenantId,
          totalAmount: 2499,
          status: 'completed',
          items: {
            create: [
              { productId: sneakers.id, quantity: 1, unitPrice: sneakers.price },
            ],
          },
        },
      })
    );

    res.json({
      message: 'Sample data seeded successfully',
      counts: {
        customers: customers.length,
        products: products.length,
        orders: orders.length,
      },
    });
  } catch (error) {
    console.error('Seed sample data error:', error);
    res.status(500).json({ message: 'Failed to seed sample data', error: error.message });
  }
};
