/// <reference types="vite/client" />
import { createClient } from '@supabase/supabase-js';

const env = (import.meta as any).env || {};
const supabaseUrl = env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = env.VITE_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  !supabaseUrl.includes('your-project-id') &&
  !supabaseAnonKey.includes('your-anon-key')
);

// Fallback dummy client for build-time or when keys are placeholders
export const supabase = createClient(
  isSupabaseConfigured ? supabaseUrl : 'https://placeholder.supabase.co',
  isSupabaseConfigured ? supabaseAnonKey : 'placeholder-anon-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  }
);

/**
 * Storage bucket name for academic assets
 */
export const STORAGE_BUCKET = 'academic-vault';

/**
 * Optional Custom CDN / Cloudflare R2 proxy URL for $0 cached egress fees.
 * Example: https://cdn.elcivilo.com or https://pub-xxxx.r2.dev or a Cloudflare Worker URL.
 */
export const STORAGE_CDN_URL = (import.meta.env.VITE_STORAGE_CDN_URL || '').replace(/\/$/, '');

/**
 * Transforms a Supabase Storage URL to use a custom CDN / Cloudflare R2 proxy URL
 * when configured, offloading 100% of cached egress bandwidth from Supabase.
 */
export function getOptimizedFileUrl(url: string): string {
  if (!url) return '';
  if (!STORAGE_CDN_URL) return url;

  // If already pointing to CDN, keep it
  if (url.startsWith(STORAGE_CDN_URL)) return url;

  // If it's a Supabase storage public URL, rewrite to the CDN proxy
  const supabaseStoragePrefix = `${supabaseUrl}/storage/v1/object/public`;
  if (url.startsWith(supabaseStoragePrefix)) {
    return url.replace(supabaseStoragePrefix, STORAGE_CDN_URL);
  }

  return url;
}

export interface UploadProgressInfo {
  percent: number;
  loadedBytes: number;
  totalBytes: number;
  speedText: string;
}

/**
 * Uploads a file to Supabase Storage with real-time streaming progress tracking
 * and max 1-year browser/CDN caching headers to prevent repeated egress downloads.
 */
export function uploadAcademicFile(
  file: File,
  folder: string = 'general',
  onProgress?: (progress: UploadProgressInfo) => void
): Promise<{ publicUrl: string; storagePath: string }> {
  if (!isSupabaseConfigured) {
    // Generate an in-memory/blob data URL as fallback
    const mockUrl = URL.createObjectURL(file);
    return Promise.resolve({
      publicUrl: mockUrl,
      storagePath: `${folder}/${Date.now()}_${file.name}`,
    });
  }

  return new Promise((resolve, reject) => {
    const fileExt = file.name.split('.').pop() || 'pdf';
    const fileName = `${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${fileExt}`;
    const filePath = `${folder}/${fileName}`;

    supabase.auth.getSession().then(({ data }) => {
      const token = data.session?.access_token;
      const xhr = new XMLHttpRequest();
      const uploadUrl = `${supabaseUrl}/storage/v1/object/${STORAGE_BUCKET}/${filePath}`;
      const startTime = Date.now();

      xhr.open('POST', uploadUrl, true);
      xhr.setRequestHeader('apikey', supabaseAnonKey);
      xhr.setRequestHeader('Authorization', `Bearer ${token || supabaseAnonKey}`);
      xhr.setRequestHeader('x-upsert', 'true');
      // Set high cacheControl (1 year = 31536000 seconds, immutable) so browsers and CDNs
      // cache the document locally instead of constantly re-requesting from Supabase origin.
      xhr.setRequestHeader('cache-control', 'public, max-age=31536000, s-maxage=31536000, immutable');
      if (file.type) {
        xhr.setRequestHeader('Content-Type', file.type);
      }

      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable && onProgress) {
          const percent = Math.min(99, Math.round((e.loaded / e.total) * 100));
          const elapsedSec = (Date.now() - startTime) / 1000;
          const speedBytesPerSec = elapsedSec > 0 ? e.loaded / elapsedSec : 0;
          const speedText =
            speedBytesPerSec > 1024 * 1024
              ? `${(speedBytesPerSec / (1024 * 1024)).toFixed(1)} MB/s`
              : `${Math.round(speedBytesPerSec / 1024)} KB/s`;

          onProgress({
            percent,
            loadedBytes: e.loaded,
            totalBytes: e.total,
            speedText,
          });
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          onProgress?.({
            percent: 100,
            loadedBytes: file.size,
            totalBytes: file.size,
            speedText: 'Complete',
          });
          const { data: pubData } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(filePath);
          const rawUrl = pubData.publicUrl;
          const publicUrl = getOptimizedFileUrl(rawUrl);

          resolve({
            publicUrl,
            storagePath: filePath,
          });
        } else {
          try {
            const parsed = JSON.parse(xhr.responseText);
            let errMsg = parsed.message || parsed.error || `Upload failed (Status ${xhr.status})`;
            if (errMsg.includes('row-level security') || parsed.code === 'AccessDenied' || parsed.statusCode === '403') {
              errMsg = "Supabase Storage RLS Error: Storage policy blocked upload to 'academic-vault'. Please run the SQL fix script in your Supabase SQL Editor to allow uploads.";
            }
            reject(new Error(errMsg));
          } catch {
            reject(new Error(`Upload failed with status ${xhr.status}`));
          }
        }
      };

      xhr.onerror = () => {
        reject(new Error('Network connection error while uploading to Supabase.'));
      };

      xhr.ontimeout = () => {
        reject(new Error('Upload request timed out. Please try a smaller file or faster connection.'));
      };

      xhr.timeout = 180000; // 3 minutes timeout for large files
      xhr.send(file);
    }).catch(reject);
  });
}

/**
 * Deletes a file from Supabase Storage
 */
export async function deleteAcademicFile(storagePath: string): Promise<void> {
  if (!isSupabaseConfigured || !storagePath) return;

  const { error } = await supabase.storage.from(STORAGE_BUCKET).remove([storagePath]);
  if (error) {
    console.warn('Could not delete storage object:', error.message);
  }
}
