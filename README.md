# Ghar Tak — Wholesale Grocery Delivery (MERN + Capacitor)

Ghar Tak (گھر تک) is a wholesale-rate grocery delivery app for Pakistani households and shopkeepers. Customers browse everyday kiryana essentials, see the bazaar price struck through, pay the lower Ghar Tak wholesale price, and choose a managed delivery area. The business earns from the **delivery charge**; goods are sold at wholesale rates. Phase 1 is Cash on Delivery only.

This repository contains:

- `backend/` — Node.js 20+, Express, MongoDB/Mongoose REST API
- `frontend/` — React 18 + Vite + Tailwind CSS web app, packaged for Android with Capacitor 7
- `.github/workflows/build-apk.yml` — GitHub Actions debug APK build
- `assets/` (inside `frontend/`) — source artwork for `@capacitor/assets`

---

## Features delivered in Phase 1

### Customer web + Android

- Home: hero, search, chalkboard **Aaj ka rate** board, categories, best rates, how it works, most ordered, bulk buyer banner with WhatsApp/call.
- Shop: URL-driven filters for search, category, price range, in-stock, sorting and pagination.
- Product: gallery, pack size, bazaar vs wholesale prices, savings badge, stock warnings, min/max quantity stepper, Add to cart, Buy now, related products.
- Cart: localStorage persistence, server price/stock recheck, savings summary, minimum-order warning.
- Checkout: login required, address form prefilled from saved address, zone picker with charges, rider note, save address, COD only, server-authoritative totals.
- Orders: success page, list, detail timeline, cancel before packing, "order these items again".
- Accounts: register, login, profile, saved address, change password, forgot/reset password by email (30-minute link).
- Mobile feel: bottom tab bar, safe-area padding, Android back-button handling, green status bar.
- Download app: QR + Download/Install button on home, header and `/download`; installable PWA manifest/service worker. Set `VITE_APP_DOWNLOAD_URL` to an APK or Play Store link when one is hosted.

### Admin

- Dashboard: total delivery income, this month, awaiting delivery, today's orders, new orders, customers, stock alerts, daily bar chart (income/orders/goods value, 7/14/30/90 days), latest orders, status counts, low stock, best sellers.
- Orders: status tabs with counts, search, one-click next step, status update with note and email checkbox, cancel with reason (restocks items), mark cash received, printable delivery slip.
- Products: search/filter, inline stock editing, visible toggle, featured star, full add/edit form with Cloudinary images (keep/remove/add), prices, stock, min/max, brand, unit, tags.
- Categories: CRUD, icon/photo, sort order, visible toggle; delete blocked while products exist.
- Customers: order count, delivered value, block/unblock, role change.
- Riders: create and remove rider logins (including the default rider), block/unblock riders. Removing a rider unassigns its orders. Assign riders from an order's detail page; riders only see their assigned deliveries. When a rider starts a delivery, the rider dashboard shows a map of the delivery address with Directions/Open Map links.
- Settings: delivery areas and zones, flat charge, free delivery threshold, minimum order (global and per area), store open/closed switch and message, delivery time text, contact info, alert emails, Cloudinary/SMTP status, test email.

### Server business rules

- Client prices are never trusted; products are loaded from MongoDB and all totals are recomputed.
- Active status, stock, min/max quantity, minimum order and store-open checks run server side.
- Stock is reserved atomically with `updateOne({ stock: { $gte: qty } }, { $inc: { stock: -qty } })`; failures roll back.
- Cancelling an order restores stock exactly once.
- Order numbers use `GT-YYMMDD-XXXXX`.
- Marking Delivered sets `paymentStatus = 'paid'`.
- Status only moves forward (`placed → confirmed → packed → out_for_delivery → delivered`) or to `cancelled`.
- Emails are non-blocking; if SMTP is missing, they are logged and skipped.
- On **Delivered**, the customer receives a thank-you email with the order summary and product images. When a **rider** marks the order delivered, the admin alert recipients also receive a delivery email with the rider's name, phone and cash collected.
- Product images appear in order emails; the category image is used as a fallback when a product has no photo.

---

## 1. Local setup

Requirements: **Node.js 20+**, npm, MongoDB running locally or a MongoDB Atlas URI.

### Backend

```bash
cd backend
npm install
copy .env.example .env
```

Edit `backend/.env`:

- `MONGODB_URI=mongodb://localhost:27017/ghartak` (or your Atlas URI)
- `JWT_SECRET` — long random string
- SMTP values (see Gmail steps below)
- Cloudinary values (see below)

Seed the admin and rider accounts (no default products, categories or demo customers):

```bash
npm run seed
```

Start API:

```bash
npm run dev
```

Health check: <http://localhost:5000/health>

### Frontend

```bash
cd frontend
npm install
copy .env.example .env
# VITE_API_URL=http://localhost:5000/api
npm run dev
```

Open <http://localhost:5173>. Admin panel: <http://localhost:5173/admin>.

Default seed logins (printed by the seed script):

| Role | Email | Password |
|---|---|---|
| Admin | `muhammadsoman757@gmail.com` | `Admin@12345` |
| Rider | `rider@ghartak.pk` | `Rider@12345` |

Change these immediately in production via `.env` seed variables before seeding, and change passwords after login. Riders sign in at `/login` and are taken to the rider dashboard at `/rider`.

---

## 2. Gmail App Password (SMTP)

Gmail no longer accepts normal account passwords for SMTP. Steps:

1. Go to <https://myaccount.google.com/security>.
2. Turn on **2-Step Verification**.
3. Open **App passwords** (under 2-Step Verification) or visit <https://myaccount.google.com/apppasswords>.
4. Select app: **Mail**, device: **Windows Computer** (or other).
5. Google generates a 16-character password with spaces removed conceptually — use it exactly as shown in the password field.
6. In `backend/.env` set:

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=youremail@gmail.com
SMTP_PASS=your_16_character_app_password
SMTP_FROM="Ghar Tak <youremail@gmail.com>"
```

7. In Admin → Settings add your alert emails and use **Send test email**.
8. If SMTP is not configured, order placement still succeeds; emails are skipped with a console warning.

For other providers, set the provider's host, port and `SMTP_SECURE=true` only for port 465.

---

## 3. Cloudinary setup

All product and category images are stored on Cloudinary using multer memory storage and upload streams with `width: 1600`, `height: 1600`, `crop: limit`, `quality: auto:good`, `fetch_format: auto`.

1. Create a free Cloudinary account: <https://cloudinary.com>.
2. Open the Dashboard and copy **Cloud Name**, **API Key**, **API Secret**.
3. Add to `backend/.env`:

```env
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=123456789012345
CLOUDINARY_API_SECRET=your_api_secret
```

4. Restart the backend. Admin → Settings will show **Cloudinary: Configured**.
5. Maximum 6 product images, 5 MB each; allowed types: JPG, PNG, WEBP, AVIF.
6. Without images, products render as a coloured tile with the category icon.

---

## 4. Seeding

`npm run seed` is idempotent: it upserts the admin and rider accounts, 3 delivery zones and 1 delivery area: Orangi Town, Karachi. It creates **no products, categories or demo customer** — add your own catalogue from **Admin → Categories** and **Admin → Products**. It does not overwrite existing settings values except filling empty defaults. The default rider is seeded only once; if an admin removes it, later seed runs do not recreate it. If the old `admin@ghartak.pk` admin exists, the seed migrates it to `SEED_ADMIN_EMAIL`.

Seeded zones: Nearby Area (Rs 100), City Area (Rs 150), Outer Area (Rs 220).

The delivery area is limited to **Orangi Town, Karachi only**, mapped to the Nearby Area zone (Rs 100 delivery charge, no extra minimum). Admin can edit, deactivate or remove areas in **Admin → Settings → Delivery areas**. Checkout only accepts active areas and the server revalidates the selected area, its charge and its minimum order.

---

## 5. Deployment

### Option A — Render/Railway API + Vercel/Netlify frontend

**Backend (Render or Railway)**

1. Create a Web Service pointing to the `backend` folder.
2. Build command: `npm install`
3. Start command: `npm start`
4. Add all backend `.env` variables in the platform dashboard.
5. Use a managed MongoDB (Atlas) URI.
6. Set `CLIENT_URL` to the deployed frontend URL.
7. Run `npm run seed` once using a one-off shell or locally against the same Atlas database.

**Frontend (Vercel/Netlify)**

1. Framework: Vite. Root directory: `frontend`.
2. Build command: `npm run build`, output: `dist`.
3. Environment variable: `VITE_API_URL=https://your-backend.onrender.com/api`.
4. Add the deployed frontend URL to backend `CORS_ORIGINS` or `CLIENT_URL`.

### Option B — one server

Serve `frontend/dist` from Express by adding a static route in `backend/app.js` before the not-found middleware:

```js
const path = require('path');
app.use(express.static(path.join(__dirname, '..', 'frontend', 'dist')));
app.get('*', (_req, res) => res.sendFile(path.join(__dirname, '..', 'frontend', 'dist', 'index.html')));
```

Then set `VITE_API_URL=/api` when building the frontend and deploy the combined folder.

### Production checklist

- Strong `JWT_SECRET`.
- HTTPS everywhere; update `CLIENT_URL`, `CORS_ORIGINS`.
- Change seed passwords; disable public seeding.
- Verify SMTP and Cloudinary status in Admin → Settings.
- Set minimum order, delivery zones and store contact details before launch.
- MongoDB indexes are created by Mongoose; monitor slow queries and stock alerts.

---

## 6. Android APK (Capacitor 7)

### Generate assets

The native Android project is already present in `frontend/android/`. If you remove it, add it back before generating assets:

```bash
cd frontend
npm install
npx cap add android         # only if frontend/android was removed
npm run cap:assets
```

`npm run cap:assets` runs `scripts/generate-assets.mjs` and `npx capacitor-assets generate --android`. The source artwork lives in `frontend/assets/icon.png`, `frontend/assets/icon-only.png`, and `frontend/assets/splash.png`. The logo is a location pin with a house roof inside.

### Build with Android Studio

Prerequisites: **Java 17** and **Android Studio / Android SDK** (API 35 installed).

```bash
cd frontend
# Set VITE_API_URL to your live HTTPS backend URL
copy .env.example .env
npm run cap:sync            # builds the web app and syncs into android/
npm run cap:open            # opens Android Studio
```

In Android Studio: **Build → Build Bundle(s) / APK(s) → Build APK(s)**. Debug APK appears at:

```text
frontend/android/app/build/outputs/apk/debug/app-debug.apk
```

Or from PowerShell:

```powershell
npm run apk:debug
```

### Build with GitHub Actions

1. Push to `main` or `master`.
2. Add repository secret **Actions → Secrets and variables → Actions → New repository secret**:
   - Name: `VITE_API_URL`
   - Value: `https://your-live-backend.example.com/api`
3. The workflow writes `.env`, generates assets, builds the web app, syncs Capacitor, runs `gradlew assembleDebug`, and uploads the APK as an artifact named `ghar-tak-debug-apk`.

**Important:** Android builds must use a live HTTPS API URL. `http://localhost` will not work on a phone or emulator. Mixed content is disabled; use HTTPS.

---

## 7. API reference

All responses use `{ success, message, data, meta? }` or `{ success: false, error: { code, message, details? } }`. Auth uses `Authorization: Bearer <token>`.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/health` | — | API health |
| POST | `/api/auth/register` | — | Register customer, returns JWT |
| POST | `/api/auth/login` | — | Login, returns JWT |
| GET | `/api/auth/me` | Bearer | Current user |
| PUT | `/api/auth/profile` | Bearer | Update name, phone, saved address |
| PUT | `/api/auth/change-password` | Bearer | Change password |
| POST | `/api/auth/forgot-password` | — | Email 30-minute reset link |
| POST | `/api/auth/reset-password` | — | Reset password by token |
| GET | `/api/categories` | — | Visible categories |
| GET | `/api/categories/admin/all` | Admin | All categories with product counts |
| POST | `/api/categories` | Admin | Create category (multipart `image`) |
| PUT | `/api/categories/:id` | Admin | Update category |
| DELETE | `/api/categories/:id` | Admin | Delete (blocked if products exist) |
| GET | `/api/products` | — | Public products; query: search, category, minPrice, maxPrice, inStock, featured, sort, page, limit |
| GET | `/api/products/latest-prices` | — | Query `ids=a,b,c`; current price/stock for cart recheck |
| GET | `/api/products/:slugOrId` | — | Product detail + related |
| GET | `/api/products/admin/all` | Admin | Paginated admin product list |
| POST | `/api/products` | Admin | Create product (multipart, up to 6 images) |
| PUT | `/api/products/:id` | Admin | Update product; send `keepImages` JSON |
| PATCH | `/api/products/:id/quick` | Admin | Quick stock/visible/featured update |
| DELETE | `/api/products/:id` | Admin | Delete product and Cloudinary images |
| POST | `/api/orders/preview` | Bearer | Preview server-calculated totals |
| POST | `/api/orders` | Bearer | Place COD order; server validates stock/prices |
| GET | `/api/orders/my` | Bearer | Current customer's orders |
| GET | `/api/orders/:id` | Bearer | Order detail (own, or any for admin) |
| PATCH | `/api/orders/:id/cancel` | Bearer | Customer cancel before packing; restores stock |
| GET | `/api/orders/admin/all` | Admin | Orders with status tabs/search/pagination + counts |
| PATCH | `/api/orders/admin/:id/status` | Admin | Forward status/cancel, optional customer email |
| PATCH | `/api/orders/admin/:id/pay` | Admin | Mark COD cash received |
| PATCH | `/api/orders/admin/:id/assign` | Admin | Assign or clear a rider (`riderId`) |
| GET | `/api/orders/rider` | Rider | Assigned deliveries |
| PATCH | `/api/orders/rider/:id/status` | Rider | Mark `out_for_delivery` or `delivered` |
| GET | `/api/admin/dashboard` | Admin | Dashboard stats and charts; query `range=7|14|30|90` |
| GET | `/api/admin/customers` | Admin | Customers + order count/delivered value |
| PATCH | `/api/admin/customers/:id/block` | Admin | Block/unblock |
| PATCH | `/api/admin/customers/:id/role` | Admin | Change role (customer/admin/rider) |
| GET | `/api/admin/riders` | Admin | List rider accounts |
| POST | `/api/admin/riders` | Admin | Create a rider login |
| DELETE | `/api/admin/riders/:id` | Admin | Remove a rider (including default) and unassign its orders |
| GET | `/api/settings/public` | — | Public store info and active zones |
| GET | `/api/settings/admin` | Admin | Full settings + integration status |
| PUT | `/api/settings` | Admin | Save settings |
| POST | `/api/settings/test-email` | Admin | Send test email |
| GET | `/api/settings/smtp-status` | Admin | Verify SMTP connection |

---

## 8. Troubleshooting

| Problem | Fix |
|---|---|
| Frontend shows network errors | Confirm backend is running on port 5000 and `VITE_API_URL` is correct. Restart Vite after `.env` changes. |
| CORS error in browser | Add the exact frontend origin to `CLIENT_URL` or `CORS_ORIGINS` and restart backend. Capacitor origins `capacitor://localhost` and `https://localhost` are always allowed. |
| `MONGODB_URI is not configured` | Ensure `backend/.env` exists and contains a URI. For Atlas, allow your IP and use URL-encoded password. |
| Seed fails with duplicate email | Expected on repeat runs; seed upserts. Check the printed credentials. |
| Images fail to upload | Verify Cloudinary env vars, image type/size and backend restart. Check Admin → Settings status. |
| No emails arrive | Check Gmail App Password, `SMTP_USER`/`SMTP_PASS`, spam folder, and Admin → Settings → Send test email. Orders never block on email. |
| Stock not restoring | Cancels after packing are blocked by design; only `placed`/`confirmed` restore stock. |
| Minimum order error at checkout | Raise or lower `minimumOrderAmount` in Admin → Settings. |
| APK calls localhost | Rebuild with `VITE_API_URL` pointing to a live HTTPS API. Clear the Android app data if needed. |
| Android back button exits unexpectedly | Expected on root tabs; on deeper pages it navigates back. |
| Port already in use | Change `PORT` in backend `.env` or Vite `server.port`, and update URLs. |

---

## 9. Phase 2 extension points

Phase 1 is modular so future modules fit without rewrites:

- `Order.paymentMethod` is an enum, ready for `jazzcash`, `easypaisa`, `bank_transfer`, `card`; webhooks can update `paymentStatus`.
- `authRoutes` can add OTP endpoints; `User` can gain phone verification fields.
- Notification service is centralized in `backend/services/notificationService.js` for WhatsApp/push.
- `Order` has a `rider` reference; extend rider assignment with zones, availability or live tracking.
- `shippingAddress` can gain map coordinates; zone charges can be replaced with distance calculation.
- Settings already exposes minimum order and free delivery; coupons/loyalty can be new models applied in `buildOrderQuote`.
- Product tags and category icons support bilingual names/Urdu RTL expansion.
- Reports can reuse dashboard aggregations in `adminController.dashboard`.

Build Phase 2 one module at a time after Phase 1 is verified.
