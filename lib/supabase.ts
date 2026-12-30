import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export type Blog = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  body: string;
  image_url: string;
  published: boolean;
  created_at: string;
  updated_at: string;
};

export type BlogInput = {
  title: string;
  slug: string;
  excerpt: string;
  body: string;
  image_url: string;
  published: boolean;
};

function readEnv(name: string) {
  const value = process.env[name]?.trim();
  return value ? value : "";
}

export function missingPublicSupabaseEnv() {
  const missing: string[] = [];
  if (!readEnv("SUPABASE_URL")) missing.push("SUPABASE_URL");
  if (!readEnv("SUPABASE_ANON_KEY")) missing.push("SUPABASE_ANON_KEY");
  return missing;
}

export function missingAdminEnv() {
  const missing = missingPublicSupabaseEnv();
  if (!readEnv("SUPABASE_SERVICE_ROLE_KEY")) missing.push("SUPABASE_SERVICE_ROLE_KEY");
  if (!readEnv("ADMIN_PASSWORD")) missing.push("ADMIN_PASSWORD");
  return missing;
}

export function isPublicSupabaseConfigured() {
  return missingPublicSupabaseEnv().length === 0;
}

export function isAdminConfigured() {
  return missingAdminEnv().length === 0;
}

export function getPublicSupabase(): SupabaseClient | null {
  if (!isPublicSupabaseConfigured()) return null;
  return createClient(readEnv("SUPABASE_URL"), readEnv("SUPABASE_ANON_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function getAdminSupabase(): SupabaseClient | null {
  if (!readEnv("SUPABASE_URL") || !readEnv("SUPABASE_SERVICE_ROLE_KEY")) return null;
  return createClient(readEnv("SUPABASE_URL"), readEnv("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function isValidSlug(value: string) {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}
