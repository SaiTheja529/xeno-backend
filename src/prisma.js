// src/prisma.js
require('dotenv').config();

const { PrismaClient } = require('@prisma/client');
const { PrismaMariaDb } = require('@prisma/adapter-mariadb'); // we used this before

// Use the DATABASE_URL from your .env, e.g.
// DATABASE_URL="mysql://root:password@localhost:3306/xeno_shopify"
const adapter = new PrismaMariaDb(process.env.DATABASE_URL);

// Create the Prisma client with the adapter
const prisma = new PrismaClient({ adapter });

// (Optional debug) – you can comment this out later
// console.log('Prisma models:', Object.keys(prisma));

module.exports = prisma;
