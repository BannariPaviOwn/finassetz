import { getAdminSupabase } from "@/lib/supabase";

export const BLOG_IMAGE_BUCKET = "blog-images";
export const MAX_BLOG_IMAGE_BYTES = 5 * 1024 * 1024;

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const EXT_BY_TYPE: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

export type BlogImageResult =
  | { ok: true; url: string; path: string }
  | { ok: false; message: string };

function supabaseUrl() {
  return process.env.SUPABASE_URL?.trim().replace(/\/$/, "") ?? "";
}

export function blogImagePublicUrl(path: string) {
  const base = supabaseUrl();
  const clean = path.replace(/^\/+/, "");
  return `${base}/storage/v1/object/public/${BLOG_IMAGE_BUCKET}/${clean}`;
}

export function blogImagePathFromUrl(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "";
  const marker = `/storage/v1/object/public/${BLOG_IMAGE_BUCKET}/`;
  const index = trimmed.indexOf(marker);
  if (index >= 0) return decodeURIComponent(trimmed.slice(index + marker.length));
  if (!/^https?:\/\//i.test(trimmed)) return trimmed.replace(/^\/+/, "");
  return "";
}

export function readBlogImageFile(formData: FormData): File | null {
  const value = formData.get("image");
  if (!(value instanceof File) || value.size === 0) return null;
  return value;
}

function validateBlogImage(file: File) {
  if (!ALLOWED_TYPES.has(file.type)) {
    return "Use a JPG, PNG, WebP, or GIF image.";
  }
  if (file.size > MAX_BLOG_IMAGE_BYTES) {
    return "Keep the image under 5 MB.";
  }
  return "";
}

async function ensureBlogImageBucket() {
  const client = getAdminSupabase();
  if (!client) return { ok: false as const, message: "Admin is not connected to Supabase yet." };

  const listed = await client.storage.listBuckets();
  if (listed.error) {
    return { ok: false as const, message: listed.error.message || "Storage could not be checked." };
  }

  const exists = (listed.data ?? []).some((bucket) => bucket.name === BLOG_IMAGE_BUCKET);
  if (exists) return { ok: true as const };

  const created = await client.storage.createBucket(BLOG_IMAGE_BUCKET, {
    public: true,
    fileSizeLimit: MAX_BLOG_IMAGE_BYTES,
    allowedMimeTypes: [...ALLOWED_TYPES],
  });
  if (created.error && !/already exists/i.test(created.error.message)) {
    return { ok: false as const, message: created.error.message || "The image bucket could not be created." };
  }
  return { ok: true as const };
}

export async function uploadBlogImage(file: File, slug: string): Promise<BlogImageResult> {
  const invalid = validateBlogImage(file);
  if (invalid) return { ok: false, message: invalid };

  const client = getAdminSupabase();
  if (!client) return { ok: false, message: "Admin is not connected to Supabase yet." };

  const bucket = await ensureBlogImageBucket();
  if (!bucket.ok) return bucket;

  const ext = EXT_BY_TYPE[file.type] ?? "jpg";
  const safeSlug = slug.replace(/[^a-z0-9-]/g, "").slice(0, 80) || "blog";
  const path = `${safeSlug}/${crypto.randomUUID()}.${ext}`;
  const bytes = Buffer.from(await file.arrayBuffer());

  const { error } = await client.storage.from(BLOG_IMAGE_BUCKET).upload(path, bytes, {
    contentType: file.type,
    upsert: false,
  });
  if (error) {
    return { ok: false, message: error.message || "The image could not be uploaded." };
  }

  return { ok: true, url: blogImagePublicUrl(path), path };
}

export async function deleteBlogImage(imageUrl: string) {
  const path = blogImagePathFromUrl(imageUrl);
  if (!path) return;

  const client = getAdminSupabase();
  if (!client) return;

  await client.storage.from(BLOG_IMAGE_BUCKET).remove([path]);
}
