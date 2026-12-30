"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  ADMIN_COOKIE,
  adminCookieOptions,
  createAdminSessionValue,
  isAdminAuthenticated,
  passwordsMatch,
} from "@/lib/admin-auth";
import { deleteBlogImage, readBlogImageFile, uploadBlogImage } from "@/lib/blog-images";
import { createBlog, deleteBlog, getAdminBlog, updateBlog } from "@/lib/blogs";
import { isAdminConfigured, isValidSlug, slugify, type BlogInput } from "@/lib/supabase";

export type AdminFormState = { error: string } | null;

function readBlogInput(formData: FormData): Omit<BlogInput, "image_url"> | { error: string } {
  const title = String(formData.get("title") ?? "").trim();
  const slugSource = String(formData.get("slug") ?? "").trim();
  const excerpt = String(formData.get("excerpt") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const published = formData.get("published") === "on" || formData.get("published") === "true";
  const slug = slugify(slugSource || title);

  if (!title) return { error: "Enter a title." };
  if (!slug || !isValidSlug(slug)) return { error: "Enter a slug using lowercase letters, numbers, and hyphens." };
  if (!body) return { error: "Enter the blog body." };

  return { title, slug, excerpt, body, published };
}

function wantsImageRemoved(formData: FormData) {
  return formData.get("remove_image") === "on" || formData.get("remove_image") === "true";
}

async function resolveImageUrl(
  formData: FormData,
  slug: string,
  currentUrl: string,
): Promise<{ image_url: string } | { error: string }> {
  const file = readBlogImageFile(formData);
  const remove = wantsImageRemoved(formData);

  if (file) {
    const uploaded = await uploadBlogImage(file, slug);
    if (!uploaded.ok) return { error: uploaded.message };
    if (currentUrl && currentUrl !== uploaded.url) {
      await deleteBlogImage(currentUrl);
    }
    return { image_url: uploaded.url };
  }

  if (remove && currentUrl) {
    await deleteBlogImage(currentUrl);
    return { image_url: "" };
  }

  return { image_url: currentUrl };
}

async function requireAdmin() {
  if (!isAdminConfigured()) {
    redirect("/admin");
  }
  if (!(await isAdminAuthenticated())) {
    redirect("/admin");
  }
}

export async function loginAdmin(_prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  if (!isAdminConfigured()) {
    return { error: "Admin is not configured yet. Add the environment variables, then try again." };
  }

  const password = String(formData.get("password") ?? "");
  const expected = process.env.ADMIN_PASSWORD?.trim() ?? "";
  if (!password || !passwordsMatch(password, expected)) {
    return { error: "That password is not correct." };
  }

  const session = createAdminSessionValue();
  if (!session) {
    return { error: "Admin is not configured yet. Add ADMIN_PASSWORD, then try again." };
  }

  const store = await cookies();
  store.set(ADMIN_COOKIE, session, adminCookieOptions());
  redirect("/admin");
}

export async function logoutAdmin() {
  const store = await cookies();
  store.set(ADMIN_COOKIE, "", { ...adminCookieOptions(), maxAge: 0 });
  redirect("/admin");
}

export async function createBlogAction(_prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  await requireAdmin();
  const input = readBlogInput(formData);
  if ("error" in input) return input;

  const image = await resolveImageUrl(formData, input.slug, "");
  if ("error" in image) return image;

  const result = await createBlog({ ...input, image_url: image.image_url });
  if (!result.ok) {
    if (image.image_url) await deleteBlogImage(image.image_url);
    return { error: result.message };
  }

  revalidatePath("/admin");
  revalidatePath("/blogs");
  revalidatePath(`/blogs/${result.data.slug}`);
  redirect("/admin");
}

export async function updateBlogAction(_prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "").trim();
  if (!id) return { error: "This blog could not be found." };

  const input = readBlogInput(formData);
  if ("error" in input) return input;

  const existing = await getAdminBlog(id);
  if (!existing.ok) return { error: existing.message };
  if (!existing.data) return { error: "This blog could not be found." };

  const image = await resolveImageUrl(formData, input.slug, existing.data.image_url);
  if ("error" in image) return image;

  const result = await updateBlog(id, { ...input, image_url: image.image_url });
  if (!result.ok) return { error: result.message };

  revalidatePath("/admin");
  revalidatePath("/blogs");
  revalidatePath(`/blogs/${existing.data.slug}`);
  revalidatePath(`/blogs/${result.data.slug}`);
  redirect("/admin");
}

export async function deleteBlogAction(_prev: AdminFormState, formData: FormData): Promise<AdminFormState> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "").trim();
  const slug = String(formData.get("slug") ?? "").trim();
  if (!id) return { error: "This blog could not be found." };

  const existing = await getAdminBlog(id);
  const result = await deleteBlog(id);
  if (!result.ok) return { error: result.message };

  if (existing.ok && existing.data?.image_url) {
    await deleteBlogImage(existing.data.image_url);
  }

  revalidatePath("/admin");
  revalidatePath("/blogs");
  if (slug) revalidatePath(`/blogs/${slug}`);
  redirect("/admin");
}
