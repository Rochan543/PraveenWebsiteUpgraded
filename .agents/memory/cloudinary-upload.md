---
name: Cloudinary upload pattern
description: How image uploads are handled in VR Camphor — memory storage + Cloudinary stream, no local disk
---

Use `multer.memoryStorage()` and upload via `cloudinary.uploader.upload_stream()`. Import cloudinary dynamically (`await import("cloudinary")`) to avoid hard crash if package is missing.

The static `express.static(UPLOAD_DIR)` line in `app.ts` must be removed when switching to Cloudinary — UPLOAD_DIR is now an empty string and serving it would be a no-op or error.

**Why:** Local disk uploads don't persist in Replit's container restarts; Cloudinary gives persistent CDN URLs.

**How to apply:** Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET env vars. Upload endpoint returns `{ url, publicId }` for single or `{ urls, publicIds }` for batch.
