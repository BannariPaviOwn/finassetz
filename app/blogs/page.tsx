import type { Metadata } from "next";
import { Footer } from "@/components/content";
import { Header } from "@/components/header";
import { SetupNotice } from "@/components/setup-notice";
import { listPublishedBlogs } from "@/lib/blogs";
import { missingPublicSupabaseEnv } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Blogs · FinAssetZ",
  description: "Notes from FinAssetZ Investment Services.",
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

export default async function BlogsPage() {
  const result = await listPublishedBlogs();

  return (
    <>
      <Header />
      <main className="blog-page">
        <div className="wrap">
          <header className="blog-hero">
            <p className="eyebrow">Notes</p>
            <h1>Blogs</h1>
            <p className="lede">Notes from the FinAssetZ desk on saving, markets, and long-term investing.</p>
          </header>
          {!result.ok ? (
            <SetupNotice
              heading="h2"
              title={result.reason === "unconfigured" ? "Blogs are not connected yet" : "Blogs could not be loaded"}
              message={
                result.reason === "unconfigured"
                  ? "Add SUPABASE_URL and SUPABASE_ANON_KEY to .env.local, run the SQL in supabase/blogs.sql, then restart the site."
                  : result.message
              }
              missing={result.reason === "unconfigured" ? missingPublicSupabaseEnv() : undefined}
            />
          ) : result.data.length === 0 ? (
            <p className="fine">No published blogs yet.</p>
          ) : (
            <ul className="blog-list">
              {result.data.map((blog, index) => (
                <li key={blog.id} className={index === 0 ? "blog-featured" : undefined}>
                  <a href={`/blogs/${blog.slug}`}>
                    <span className={`blog-media${blog.image_url ? "" : " blog-media-empty"}`}>
                      {blog.image_url ? <img src={blog.image_url} alt="" /> : null}
                    </span>
                    <span className="blog-copy">
                      <span className="blog-date">{formatDate(blog.created_at)}</span>
                      <strong>{blog.title}</strong>
                      {blog.excerpt ? <p>{blog.excerpt}</p> : null}
                      <em>Read article</em>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
