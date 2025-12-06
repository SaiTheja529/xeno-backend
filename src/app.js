require('dotenv').config();
const express = require('express');
const cors = require('cors');
const prisma = require('./prisma'); // 👈 add this
const authRoutes = require('./routes/authRoutes'); //new
const metricsRoutes = require('./routes/metricsRoutes');
const devRoutes = require('./routes/devRoutes');
const shopifyRoutes = require('./routes/shopifyRoutes');






const app = express();

app.use(cors());
app.use(express.json());
app.use('/api/metrics', metricsRoutes);
app.use('/api/shopify', shopifyRoutes);

app.use('/api/dev', devRoutes);

// routes
app.use('/api/auth', authRoutes);





// Health check route
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() });
});




// DB test route
app.get('/api/test-db', async (req, res) => {
  try {
    const tenantsCount = await prisma.tenant.count();

    if (tenantsCount === 0) {
      await prisma.tenant.create({
        data: {
          name: 'Demo Tenant',
          domain: 'demo-shop.myshopify.com',
        },
      });
    }

    const tenants = await prisma.tenant.findMany();

    res.json({
      message: 'DB connection OK',
      tenants,
    });
  } catch (error) {
    console.error('DB test error:', error);
    res.status(500).json({
      error: 'DB test failed',
      details: error.message,
    });
  }
});





// Default route (optional)
app.get('/', (req, res) => {
  res.send('Xeno Backend API is running 🚀');
});

// Port from env or default 4000
const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
