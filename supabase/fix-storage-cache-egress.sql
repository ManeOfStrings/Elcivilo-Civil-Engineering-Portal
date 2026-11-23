-- ==============================================================================
-- ELCIVILO ACADEMIC PORTAL: SUPABASE STORAGE CACHE & EGRESS OPTIMIZATION
-- ==============================================================================
-- Purpose: Stop excessive Cached Egress bandwidth usage by configuring
-- HTTP Cache-Control headers to 1 Year (31,536,000 seconds) + immutable.
--
-- Instructions:
-- 1. Open your Supabase Dashboard: https://supabase.com/dashboard
-- 2. Select your project -> Go to "SQL Editor"
-- 3. Paste and run this script.
-- ==============================================================================

-- 1. Update all existing uploaded documents in 'academic-vault' to 1-Year cacheControl
UPDATE storage.objects
SET metadata = jsonb_set(
  COALESCE(metadata, '{}'::jsonb),
  '{cacheControl}',
  '"public, max-age=31536000, s-maxage=31536000, immutable"'
)
WHERE bucket_id = 'academic-vault';

-- 2. Confirm the updated cache headers
SELECT
  id,
  name,
  bucket_id,
  (metadata->>'cacheControl') AS cache_control,
  (metadata->>'size') AS file_size_bytes,
  created_at
FROM storage.objects
WHERE bucket_id = 'academic-vault'
ORDER BY created_at DESC;

