# varkyro (`varkyro.online`)

A curated web design showcase portal where website owners submit live sites, verify domain ownership (via HTML meta tag, `/varkyro-verify.txt`, or DNS TXT record), and list verified pages in a fast, searchable gallery. Each site includes **5 free pages**; additional pages are priced per page in INR and deducted atomically from a Razorpay-backed wallet.

## Features

- **Ownership Verification Engine**: Server-side 30-second verification loop (5-minute live countdown + 24-hour background retry) with SSRF protection blocking private/loopback IP ranges and strict timeouts.
- **Curated Gallery & Discovery**: Infinite-scroll card grid, hero thumbnail marquee, live online counter & 3×2 metrics grid, instant category/style/industry/color/stack filtering, and search with live suggestions and `+ Add your site` fallback.
- **Wallet & Razorpay Billing (INR)**: 5 free pages per site, exact price calculator for 400+ pages, Razorpay Checkout order creation, HMAC-SHA256 payment signature verification, webhook handler (`/api/webhooks/razorpay`), and atomic wallet deductions.
- **AI Help Assistant**: Server-routed Gemini (`@google/genai`) and OpenAI assistant with rate limiting and built-in guidance for 400+ page listings.
- **SEO & AI Discovery**: Serves `/robots.txt`, `/llms.txt`, and dynamic `/sitemap.xml`, plus route-specific Open Graph and JSON-LD metadata.

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and set your keys (`GEMINI_API_KEY`, and optionally `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `OPENAI_API_KEY`, `PRICE_PER_PAGE_INR`).
3. Start the full-stack server on port 3000:
   ```bash
   npm run dev
   ```

## Deploying on Free Tiers (Render / Railway / Fly / VPS)

1. Build the client bundle:
   ```bash
   npm run build
   ```
2. Start the production server:
   ```bash
   npm run start
   ```
3. Configure environment variables (`GEMINI_API_KEY`, `APP_URL`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `SESSION_SECRET`, `PRICE_PER_PAGE_INR`) in your hosting provider's dashboard.
4. In Razorpay Dashboard (Test Mode), add a webhook pointing to `https://varkyro.online/api/webhooks/razorpay` for `payment.captured` and `order.paid` events.

## Contact

- Email: `VARKYRO.app@gmail.com`
- Website: `https://varkyro.com/`
- X: `https://x.com/VARKYRO`
- Instagram: `https://www.instagram.com/varkyro.c`
