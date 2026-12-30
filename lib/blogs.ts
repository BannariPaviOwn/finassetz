import {
  getAdminSupabase,
  getPublicSupabase,
  isAdminConfigured,
  isPublicSupabaseConfigured,
  type Blog,
  type BlogInput,
} from "@/lib/supabase";

export type BlogQueryResult<T> =
  | { ok: true; data: T }
  | { ok: false; reason: "unconfigured" | "error"; message: string };

const BLOG_COLUMNS = "id, title, slug, excerpt, body, image_url, published, created_at, updated_at";
const BLOG_COLUMNS_WITHOUT_IMAGE = "id, title, slug, excerpt, body, published, created_at, updated_at";

function asBlog(row: Partial<Blog> & Pick<Blog, "id" | "title" | "slug" | "created_at" | "updated_at">): Blog {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    excerpt: row.excerpt ?? "",
    body: row.body ?? "",
    image_url: row.image_url ?? "",
    published: Boolean(row.published),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function isMissingImageColumn(error: { message?: string; code?: string } | null) {
  const message = error?.message ?? "";
  return error?.code === "42703" || (/image_url/i.test(message) && /does not exist|schema cache/i.test(message));
}

function queryError(error: { message?: string; code?: string } | null, fallback: string) {
  const message = error?.message?.trim() || fallback;
  if (isMissingImageColumn(error)) {
    return "The blogs table is missing the image_url column. Run the SQL in supabase/blogs.sql, then try again.";
  }
  return message;
}

export async function listPublishedBlogs(): Promise<BlogQueryResult<Blog[]>> {
  if (!isPublicSupabaseConfigured()) {
    return {
      ok: false,
      reason: "unconfigured",
      message: "Blog posts will appear here after Supabase is connected.",
    };
  }

  const client = getPublicSupabase();
  if (!client) {
    return {
      ok: false,
      reason: "unconfigured",
      message: "Blog posts will appear here after Supabase is connected.",
    };
  }

  let { data, error } = await client
    .from("blogs")
    .select(BLOG_COLUMNS)
    .eq("published", true)
    .order("created_at", { ascending: false });

  if (error && isMissingImageColumn(error)) {
    const fallback = await client
      .from("blogs")
      .select(BLOG_COLUMNS_WITHOUT_IMAGE)
      .eq("published", true)
      .order("created_at", { ascending: false });
    data = fallback.data as typeof data;
    error = fallback.error;
  }

  if (error) {
    return {
      ok: false,
      reason: "error",
      message: queryError(error, "Published blogs could not be loaded."),
    };
  }

  return { ok: true, data: (data ?? []).map((row) => asBlog(row as Blog)) };
}

export async function getPublishedBlog(slug: string): Promise<BlogQueryResult<Blog | null>> {
  if (!isPublicSupabaseConfigured()) {
    return {
      ok: false,
      reason: "unconfigured",
      message: "This blog cannot be loaded until Supabase is connected.",
    };
  }

  const client = getPublicSupabase();
  if (!client) {
    return {
      ok: false,
      reason: "unconfigured",
      message: "This blog cannot be loaded until Supabase is connected.",
    };
  }

  let { data, error } = await client
    .from("blogs")
    .select(BLOG_COLUMNS)
    .eq("slug", slug)
    .eq("published", true)
    .maybeSingle();

  if (error && isMissingImageColumn(error)) {
    const fallback = await client
      .from("blogs")
      .select(BLOG_COLUMNS_WITHOUT_IMAGE)
      .eq("slug", slug)
      .eq("published", true)
      .maybeSingle();
    data = fallback.data as typeof data;
    error = fallback.error;
  }

  if (error) {
    return {
      ok: false,
      reason: "error",
      message: queryError(error, "This blog could not be loaded."),
    };
  }

  return { ok: true, data: data ? asBlog(data as Blog) : null };
}

export async function listAdminBlogs(): Promise<BlogQueryResult<Blog[]>> {
  if (!isAdminConfigured()) {
    return {
      ok: false,
      reason: "unconfigured",
      message: "Admin is not connected to Supabase yet.",
    };
  }

  const client = getAdminSupabase();
  if (!client) {
    return {
      ok: false,
      reason: "unconfigured",
      message: "Admin is not connected to Supabase yet.",
    };
  }

  let { data, error } = await client
    .from("blogs")
    .select(BLOG_COLUMNS)
    .order("updated_at", { ascending: false });

  if (error && isMissingImageColumn(error)) {
    const fallback = await client
      .from("blogs")
      .select(BLOG_COLUMNS_WITHOUT_IMAGE)
      .order("updated_at", { ascending: false });
    data = fallback.data as typeof data;
    error = fallback.error;
  }

  if (error) {
    return {
      ok: false,
      reason: "error",
      message: queryError(error, "Blogs could not be loaded from Supabase."),
    };
  }

  return { ok: true, data: (data ?? []).map((row) => asBlog(row as Blog)) };
}

export async function getAdminBlog(id: string): Promise<BlogQueryResult<Blog | null>> {
  const client = getAdminSupabase();
  if (!client) {
    return {
      ok: false,
      reason: "unconfigured",
      message: "Admin is not connected to Supabase yet.",
    };
  }

  let { data, error } = await client.from("blogs").select(BLOG_COLUMNS).eq("id", id).maybeSingle();
  if (error && isMissingImageColumn(error)) {
    const fallback = await client.from("blogs").select(BLOG_COLUMNS_WITHOUT_IMAGE).eq("id", id).maybeSingle();
    data = fallback.data as typeof data;
    error = fallback.error;
  }
  if (error) {
    return {
      ok: false,
      reason: "error",
      message: queryError(error, "This blog could not be loaded."),
    };
  }

  return { ok: true, data: data ? asBlog(data as Blog) : null };
}

export async function createBlog(input: BlogInput): Promise<BlogQueryResult<Blog>> {
  const client = getAdminSupabase();
  if (!client) {
    return { ok: false, reason: "unconfigured", message: "Admin is not connected to Supabase yet." };
  }

  const { data, error } = await client.from("blogs").insert(input).select(BLOG_COLUMNS).single();
  if (error || !data) {
    return {
      ok: false,
      reason: "error",
      message: queryError(error, "The blog could not be created."),
    };
  }

  return { ok: true, data: asBlog(data as Blog) };
}

export async function updateBlog(id: string, input: BlogInput): Promise<BlogQueryResult<Blog>> {
  const client = getAdminSupabase();
  if (!client) {
    return { ok: false, reason: "unconfigured", message: "Admin is not connected to Supabase yet." };
  }

  const { data, error } = await client
    .from("blogs")
    .update(input)
    .eq("id", id)
    .select(BLOG_COLUMNS)
    .single();

  if (error || !data) {
    return {
      ok: false,
      reason: "error",
      message: queryError(error, "The blog could not be updated."),
    };
  }

  return { ok: true, data: asBlog(data as Blog) };
}

export async function deleteBlog(id: string): Promise<BlogQueryResult<true>> {
  const client = getAdminSupabase();
  if (!client) {
    return { ok: false, reason: "unconfigured", message: "Admin is not connected to Supabase yet." };
  }

  const { data, error } = await client.from("blogs").delete().eq("id", id).select("id");
  if (error) {
    return {
      ok: false,
      reason: "error",
      message: queryError(error, "The blog could not be deleted."),
    };
  }

  if (!data?.length) {
    return {
      ok: false,
      reason: "error",
      message: "The blog could not be deleted.",
    };
  }

  return { ok: true, data: true };
}
