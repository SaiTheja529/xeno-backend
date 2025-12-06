<h1>⚙️ Xeno Assignment – Backend</h1>

<p>
A scalable, multi-tenant <strong>Express.js</strong> and <strong>MySQL</strong> powered backend service 
designed for the Xeno Shopify Data Ingestion & Insights workflow.  
This backend handles Shopify authentication, data ingestion, normalization, storage, 
and provides APIs consumed by the frontend.
</p>

<h2>🧱 Tech Stack</h2>
<ul>
  <li><strong>Node.js + Express.js</strong> – REST API framework</li>
  <li><strong>MySQL</strong> – Relational database</li>
  <li><strong>Prisma ORM</strong> – Type-safe database layer</li>
  <li><strong>Shopify Admin API</strong> – Source of product, customer, and order data</li>
  <li><strong>JWT Authentication</strong> (optional) – Multi-tenant access control</li>
</ul>

<h2>🧩 Key Features</h2>
<ul>
  <li>Multi-tenant Shopify store onboarding</li>
  <li>Secure token-based storage for shop credentials</li>
  <li>Ingestion of products, customers, and orders from Shopify</li>
  <li>Database normalization via Prisma</li>
  <li>REST API endpoints for sync operations and data retrieval</li>
  <li>Modular service-controller design for scalability</li>
</ul>

<h2>📁 Project Structure</h2>
<pre>
src/
├── controllers/
├── routes/
├── services/
├── prisma/
│   ├── schema.prisma
│   └── migrations/
├── middleware/
└── app.js
</pre>

<h2>🛠️ Setup Instructions</h2>

<h3>1️⃣ Install Dependencies</h3>
<pre>npm install</pre>

<h3>2️⃣ Configure Environment Variables</h3>
<p>Create a <code>.env</code> file with the following:</p>
<pre>
DATABASE_URL="mysql://user:password@localhost:3306/xeno_db"
SHOPIFY_API_VERSION="2024-01"
JWT_SECRET="your-secret"
</pre>

<h3>3️⃣ Setup Prisma</h3>
<p>Generate the Prisma client:</p>
<pre>npx prisma generate</pre>

<p>Run database migrations:</p>
<pre>npx prisma migrate dev</pre>

<h3>4️⃣ Start Development Server</h3>
<pre>npm run dev</pre>

<h2>🔗 API Integration</h2>
<p>
This backend exposes REST endpoints used by the <strong>xeno-frontend</strong> application.  
It handles Shopify API communication, processes ingestion logic, and delivers clean, 
normalized data layers for analytics.
</p>

<h2>📄 Assignment Context</h2>
<p>
This repository is part of the <strong>Xeno FDE Internship Assignment 2025</strong>, demonstrating backend engineering, 
database modeling, scalable architecture, and API development aligned with real-world enterprise data systems.
</p>
