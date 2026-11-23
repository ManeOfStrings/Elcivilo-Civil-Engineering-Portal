# Cloudflare R2 & CDN Integration Guide (Eliminate Supabase Storage Egress)

This guide shows you how to eliminate Supabase Storage **Cached Egress** fees and bandwidth limits using Cloudflare's **$0 Egress Fee** architecture.

---

## Why Supabase Egress Runs Out Rapidly

Supabase's free tier includes 2 GB / 5 GB of egress bandwidth per month. A typical civil engineering student portal serves lecture notes, syllabus files, and PYQs (typically 2 MB to 15 MB each). 
- If 50 students download or preview three 5 MB files with short cache headers, you burn **750 MB in a single morning**.
- Web scrapers (like `Bytespider` or AI crawlers) indexing PDFs can drain 10 GB in hours.
- Without 1-year browser cache headers (`max-age=31536000`), every browser re-downloads the entire file on subsequent visits.

---

## Strategy A: 3-Minute Cloudflare CDN Proxy ($0 Egress, Zero File Migration)

You can put Cloudflare's global edge network in front of your Supabase storage bucket without moving a single file!

### Step 1: Deploy the Cloudflare Worker
1. Log in to [Cloudflare Dashboard](https://dash.cloudflare.com/).
2. In the left menu, click **Workers & Pages** -> **Create Application** -> **Create Worker**.
3. Name it `elcivilo-cdn` and click **Deploy**.
4. Click **Edit code**, paste the contents of [`cloudflare/worker.js`](worker.js), and click **Save and Deploy**.
5. Go to your Worker's **Settings** -> **Variables and Secrets**:
   - Add a Variable:
     - Name: `SUPABASE_PROJECT_URL`
     - Value: `https://your-project.supabase.co` (your actual Supabase URL)
6. Copy your Worker URL (e.g. `https://elcivilo-cdn.<subdomain>.workers.dev`).

### Step 2: Configure Elcivilo to Use the CDN
1. In your `.env` (or in Vercel Project Settings -> Environment Variables), add:
   ```env
   VITE_STORAGE_CDN_URL="https://elcivilo-cdn.<subdomain>.workers.dev"
   ```
2. Redeploy your frontend on Vercel.

**How it works**:
- When students view or download files, the request hits Cloudflare edge first.
- The first request caches the file at Cloudflare's 300+ edge data centers.
- All subsequent student views and downloads are served directly from Cloudflare cache for **$0 egress**!

---

## Strategy B: Move Media to Cloudflare R2 (10 GB Free Storage, $0 Egress Forever)

Cloudflare R2 is an S3-compatible object storage designed with **zero egress fees**:
- **10 GB Storage / month**: Free
- **Class A Operations (Uploads)**: 1,000,000 free / month
- **Class B Operations (Downloads)**: 10,000,000 free / month
- **Egress Bandwidth**: **$0.00 / GB (Unlimited free egress)**

### Step 1: Create an R2 Bucket
1. In the Cloudflare Dashboard, click **R2** -> **Create bucket**.
2. Name the bucket: `academic-vault`.
3. In **Settings** -> **Public access**:
   - Enable **Allow Access via Custom Domain** (e.g. `media.yourdomain.com`) OR enable **R2.dev subdomain**.
   - Note the public URL (e.g. `https://pub-xxxx.r2.dev` or `https://media.yourdomain.com`).

### Step 2: Update Your Document URLs in Supabase Database
Because Elcivilo stores the public file URL as a standard string in the `documents` table (`file_url`), you can point documents to your R2 bucket URL with an SQL query:
```sql
UPDATE documents
SET file_url = REPLACE(file_url, 'https://<your-supabase-ref>.supabase.co/storage/v1/object/public/academic-vault', 'https://pub-xxxx.r2.dev')
WHERE file_url LIKE '%supabase.co%';
```

---

## Strategy C: Increase Browser Cache Headers on Supabase Storage

If you continue using Supabase Storage, run the SQL script in [`supabase/fix-storage-cache-egress.sql`](../supabase/fix-storage-cache-egress.sql) in your Supabase SQL Editor:
```sql
UPDATE storage.objects
SET metadata = jsonb_set(
  COALESCE(metadata, '{}'::jsonb),
  '{cacheControl}',
  '"public, max-age=31536000, s-maxage=31536000, immutable"'
)
WHERE bucket_id = 'academic-vault';
```
This forces all student browsers to store the files locally for **1 year** instead of re-downloading them every hour.

---

## Strategy D: Check for Fetch Loops and Scrapers

1. **Check Supabase Logs**:
   - Go to **Supabase Dashboard** -> **Logs & Analytics** -> **Storage Logs**.
   - Look at the top requested paths and IP addresses.
   - If you see automated user-agents (`Bytespider`, `GPTBot`, `python-requests`), they are scrapers.
2. **Robots Protection**:
   - The [`public/robots.txt`](../public/robots.txt) file has been added to block aggressive scrapers and AI bots from crawling your academic files.
3. **Download Caching in Elcivilo**:
   - When a student downloads a document, the file is now saved in local session memory, preventing duplicate downloads if they tap "Download" or "Preview" multiple times.

