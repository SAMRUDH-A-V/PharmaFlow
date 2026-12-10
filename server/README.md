# PharmaFlow API

## Setup

1. Copy `.env.example` to `.env` and set a private `JWT_SECRET` (at least 32 characters) and `MONGO_URI`.
2. From the project root, run `npm install --prefix server`.
3. Seed demo data with `npm --prefix server run seed`.
4. Start the API with `npm --prefix server run dev` (or `npm --prefix server start`).

The API listens on `process.env.PORT` or port 5000. `CLIENT_ORIGIN` (or `CLIENT_ORIGINS` / `FRONTEND_URL`) accepts comma-separated frontend origins; `http://localhost:3000` and `http://localhost:3001` remain allowed.

Purchases, sales, and order status changes use MongoDB transactions so stock changes and records commit together. The MongoDB deployment must support transactions (Atlas or a replica set); standalone MongoDB instances are not sufficient for these operations.

## Demo accounts

The seed command prints the demo email addresses and passwords after seeding. Change these credentials before using the database outside local development.

## API

All API routes are under `/api`. The health check is `GET /api/health`. Protected routes require `Authorization: Bearer <token>`. Public registration creates retailer accounts; wholesaler accounts are provisioned by an administrator or the seed script.

| Route | Access | Purpose |
| --- | --- | --- |
| `POST /api/auth/register` | Public | Create a retailer account |
| `POST /api/auth/login` | Public | Return a JWT and user profile |
| `GET /api/auth/me` | Authenticated | Return the current profile |
| `PATCH /api/auth/me` | Authenticated | Update the account's own name, pharmacy/business name, phone, or address |
| `GET /api/medicines` | Authenticated | List wholesaler batches or browse retailer catalog; response includes `isExpired` and unavailable batches |
| `GET /api/medicines/:id` | Authenticated | Read a medicine batch permitted for the user's role |
| `POST`, `PATCH /:id`, `DELETE /:id` on `/api/medicines` | Wholesaler | Create, update, and archive medicine batches |
| `GET`, `POST /api/suppliers`; `PATCH`, `DELETE /api/suppliers/:id` | Wholesaler | Manage suppliers |
| `GET /api/retailers` | Wholesaler | List linked retailer accounts and retailers that have ordered from this wholesaler, with order totals |
| `GET`, `POST /api/purchases` | Wholesaler | Record a purchase and add received stock |
| `GET`, `POST /api/sales` | Wholesaler | List sales or create a stock-deducting invoice |
| `GET /api/orders`, `GET /api/orders/:id` | Order owner | List/read orders |
| `POST /api/orders` | Retailer | Place a pending order using database prices |
| `PATCH /api/orders/:id/status` | Wholesaler | Approve, dispatch, deliver, or cancel an order |
| `GET /api/reports/summary` | Authenticated | Return role-specific totals; wholesalers also receive monthly sales/purchase series, stock breakdown, top medicines, and recent activity (`period=quarter` or `period=year`; default is six months) |
| `POST /api/ai/chat` | Authenticated | Use role-scoped live context with an LLM or database-backed fallback |

Wholesaler summaries include monthly invoice revenue, purchase spend, net sales (after discounts, excluding GST), cost of goods sold, gross profit, and MRP-based top/low batch margins. Batch margin cost uses weighted recorded purchase costs when present, otherwise the saved unit price. Sale lines snapshot weighted purchase cost for realized-profit reporting; older sales fall back to saved unit price. Gross profit excludes GST and operating expenses.

Purchase items accept `{ medicineId, batchNumber, qty, unitCost, expiryDate }`. Medicine batches may have an optional `barcode`; it can be searched alongside names and batch numbers, and each wholesaler may use the same barcode for multiple batches. Sales and orders accept `{ items: [{ medicineId, qty }] }`; sales may also pass `customerName`, `retailerId`, `invoiceNo`, and a discount percentage. Order status updates accept `{ status }`.

The assistant uses the server-only `GEMINI_API_KEY` and `GEMINI_MODEL` settings (`gemini-4-hydrogen` by default). Gemini receives the authenticated role and live MongoDB context; wholesaler context includes sales profitability, purchase-cost margins, restocking batches, current-month sales, and batches expiring next month. If Gemini is not configured, the existing OpenAI option can be used; if Gemini is unavailable, the endpoint responds with its MongoDB-backed fallback. Never put provider keys in the React environment.

The repository-root `vercel.json` installs both app dependencies and rewrites `/api/*` to the root `api/index.js` serverless entrypoint. Configure `MONGO_URI`, `JWT_SECRET`, and any AI provider key as Vercel environment variables; set `CLIENT_ORIGIN` to the deployed frontend origin. The Express app reuses a MongoDB connection between warm invocations. MongoDB must still support transactions for purchase, sale, and order writes.

To deploy the API as a separate Vercel project, set its project root to `server`. `server/vercel.json` rewrites requests to `api/index.js`, which exports the Express app from `server.js` without changing the incoming URL. `server/package.json` already declares `server.js` as its entry point and requires Node.js 22 or newer. Set `MONGO_URI` and a `JWT_SECRET` of at least 32 characters in the Vercel project environment.

The React app uses `http://localhost:5000/api` by default. To use another API origin, set `REACT_APP_API_URL` in the frontend environment before starting/building the React app. Authenticated requests attach the saved JWT; retailer carts remain local drafts, while inventory, purchase, sale, report, supplier, retailer-directory, and order records are loaded from the API.

When the seeded `wholesaler@pharmaflow.demo` account exists, public retailer registrations are linked to that demo wholesaler and appear in its retailer directory immediately. This demo association is not a general wholesaler invitation or production tenant-assignment flow.
