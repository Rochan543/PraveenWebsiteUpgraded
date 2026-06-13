import { Router, type IRouter } from "express";
import multer from "multer";
import { authenticate } from "../middlewares/authenticate";

const router: IRouter = Router();

const CLOUDINARY_CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME;
const CLOUDINARY_API_KEY = process.env.CLOUDINARY_API_KEY;
const CLOUDINARY_API_SECRET = process.env.CLOUDINARY_API_SECRET;

const isCloudinaryConfigured = !!(CLOUDINARY_CLOUD_NAME && CLOUDINARY_API_KEY && CLOUDINARY_API_SECRET);

let cloudinary: any = null;
if (isCloudinaryConfigured) {
  import("cloudinary").then((mod) => {
    cloudinary = mod.v2;
    cloudinary.config({
      cloud_name: CLOUDINARY_CLOUD_NAME,
      api_key: CLOUDINARY_API_KEY,
      api_secret: CLOUDINARY_API_SECRET,
    });
  }).catch(() => {
    console.warn("Cloudinary package not available");
  });
}

const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const MAX_SIZE = 10 * 1024 * 1024;

const memStorage = multer.memoryStorage();
const upload = multer({
  storage: memStorage,
  limits: { fileSize: MAX_SIZE },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only jpg, jpeg, png, webp files are allowed"));
    }
  },
});

async function uploadToCloudinary(buffer: Buffer, mimetype: string, folder = "vr-camphor"): Promise<{ url: string; publicId: string }> {
  return new Promise((resolve, reject) => {
    const mimeToExt: Record<string, string> = {
      "image/jpeg": "jpg",
      "image/jpg": "jpg",
      "image/png": "png",
      "image/webp": "webp",
    };
    const resourceType = "image";
    const uploadStream = cloudinary.uploader.upload_stream(
      { folder, resource_type: resourceType, format: mimeToExt[mimetype] ?? "jpg" },
      (error: any, result: any) => {
        if (error) reject(error);
        else resolve({ url: result.secure_url, publicId: result.public_id });
      }
    );
    uploadStream.end(buffer);
  });
}

// POST /api/uploads — upload one or more images
router.post("/uploads", authenticate, upload.array("files", 10), async (req, res): Promise<void> => {
  if (!isCloudinaryConfigured) {
    res.status(503).json({
      error: "Image upload is not configured. Please set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET environment variables.",
    });
    return;
  }

  if (!cloudinary) {
    res.status(503).json({ error: "Cloudinary is not available. Ensure the cloudinary package is installed." });
    return;
  }

  const files = req.files as Express.Multer.File[];
  if (!files || files.length === 0) {
    res.status(400).json({ error: "No files uploaded" });
    return;
  }

  try {
    const uploads = await Promise.all(files.map((f) => uploadToCloudinary(f.buffer, f.mimetype)));
    const urls = uploads.map((u) => u.url);
    const publicIds = uploads.map((u) => u.publicId);
    res.json({ urls, url: urls[0], publicIds, publicId: publicIds[0] });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Upload failed" });
  }
});

// POST /api/upload — single image upload
router.post("/upload", authenticate, upload.single("file"), async (req, res): Promise<void> => {
  if (!isCloudinaryConfigured) {
    res.status(503).json({
      error: "Image upload is not configured. Please set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET environment variables.",
    });
    return;
  }

  if (!cloudinary) {
    res.status(503).json({ error: "Cloudinary is not available. Ensure the cloudinary package is installed." });
    return;
  }

  const file = req.file;
  if (!file) {
    res.status(400).json({ error: "No file uploaded" });
    return;
  }

  try {
    const { url, publicId } = await uploadToCloudinary(file.buffer, file.mimetype);
    res.json({ url, publicId });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Upload failed" });
  }
});

export const UPLOAD_DIR = "";
export default router;
