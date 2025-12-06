// src/controllers/metricsController.js
const prisma = require('../prisma');

// GET /api/metrics/summary
async function getSummary(req, res) {
  try {
    const { tenantId } = req.user;

    // total customers
    const totalCustomers = await prisma.customer.count({
      where: { tenantId },
    });

    // total orders
    const totalOrders = await prisma.order.count({
      where: { tenantId },
    });

    // total revenue
    const revenueAgg = await prisma.order.aggregate({
      where: { tenantId },
      _sum: { totalAmount: true },
    });

    const totalRevenue = revenueAgg._sum.totalAmount || 0;

    // avg order value
    const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

    // repeat customer rate: customers with >1 order / total customers
    const orderCountsByCustomer = await prisma.order.groupBy({
      by: ['customerId'],
      where: {
        tenantId,
        customerId: { not: null },
      },
      _count: { _all: true },
    });

    const repeatCustomers = orderCountsByCustomer.filter(
      (c) => c._count._all > 1
    ).length;

    const repeatCustomerRate =
      totalCustomers > 0 ? repeatCustomers / totalCustomers : 0;

    res.json({
      tenantId,
      summary: {
        totalCustomers,
        totalOrders,
        totalRevenue,
        avgOrderValue,
        repeatCustomerRate,
      },
    });
  } catch (error) {
    console.error('getSummary error:', error);
    res.status(500).json({
      message: 'Failed to fetch summary',
      error: error.message,
    });
  }
}

// GET /api/metrics/orders-by-date (DB-based)
async function getOrdersByDate(req, res) {
  try {
    const { tenantId } = req.user;

    // Group by DATE(createdAt) for this tenant
    const rows = await prisma.$queryRaw`
      SELECT DATE(createdAt) as date,
             COUNT(*) as orders,
             SUM(totalAmount) as revenue
      FROM \`Order\`
      WHERE tenantId = ${tenantId}
      GROUP BY DATE(createdAt)
      ORDER BY DATE(createdAt);
    `;

    const data = rows.map((row) => ({
      date:
        row.date instanceof Date
          ? row.date.toISOString().slice(0, 10)
          : String(row.date),
      orders: Number(row.orders),
      revenue: Number(row.revenue),
    }));

    res.json({ tenantId, data });
  } catch (error) {
    console.error('getOrdersByDate error:', error);
    res.status(500).json({
      message: 'Failed to fetch orders by date',
      error: error.message,
    });
  }
}

// GET /api/metrics/top-customers (DB-based)
async function getTopCustomers(req, res) {
  try {
    const { tenantId } = req.user;

    // 1) Group orders by customerId
    const grouped = await prisma.order.groupBy({
      by: ['customerId'],
      where: {
        tenantId,
        customerId: { not: null },
      },
      _sum: {
        totalAmount: true,
      },
      _count: {
        _all: true,
      },
      orderBy: {
        _sum: {
          totalAmount: 'desc',
        },
      },
      take: 5, // top 5
    });

    const customerIds = grouped
      .map((g) => g.customerId)
      .filter((id) => id !== null);

    if (customerIds.length === 0) {
      return res.json({ tenantId, customers: [] });
    }

    // 2) Load customer details
    const customers = await prisma.customer.findMany({
      where: { id: { in: customerIds } },
    });

    const customersById = new Map(customers.map((c) => [c.id, c]));

    // 3) Build response
    const result = grouped
      .filter((g) => g.customerId !== null)
      .map((g) => {
        const customer = customersById.get(g.customerId);
        const fullName = `${customer.firstName || ''} ${
          customer.lastName || ''
        }`.trim();

        return {
          customerId: g.customerId,
          name: fullName || customer.email || 'Unknown',
          email: customer.email,
          totalSpent: g._sum.totalAmount || 0,
          orderCount: g._count._all,
        };
      });

    res.json({ tenantId, customers: result });
  } catch (error) {
    console.error('getTopCustomers error:', error);
    res.status(500).json({
      message: 'Failed to fetch top customers',
      error: error.message,
    });
  }
}

module.exports = {
  getSummary,
  getOrdersByDate,
  getTopCustomers,
};
