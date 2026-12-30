import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Footer } from "@/components/content";
import { Header } from "@/components/header";
import { SetupNotice } from "@/components/setup-notice";
import { getPublishedBlog } from "@/lib/blogs";
import { missingPublicSupabaseEnv } from "@/lib/supabase";

export const dynamic = "force-dynamic";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const result = await getPublishedBlog(slug);
  if (!result.ok || !result.data) return { title: "Blog · FinAssetZ" };
  return { title: `${result.data.title} · FinAssetZ`, description: result.data.excerpt || undefined };
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const result = await getPublishedBlog(slug);

  if (result.ok && !result.data) notFound();

  return (
    <>
      <Header />
      <main className="blog-article">
        <div className="wrap blog-article-inner">
          <a className="back" href="/blogs">
            Back to blogs
          </a>
          {!result.ok ? (
            <SetupNotice
              title={result.reason === "unconfigured" ? "Blogs are not connected yet" : "This blog could not be loaded"}
              message={
                result.reason === "unconfigured"
                  ? "Add SUPABASE_URL and SUPABASE_ANON_KEY to .env.local, run the SQL in supabase/blogs.sql, then restart the site."
                  : result.message
              }
              missing={result.reason === "unconfigured" ? missingPublicSupabaseEnv() : undefined}
            />
          ) : result.data ? (
            <>
              <p className="eyebrow">{formatDate(result.data.created_at)}</p>
              <h1>{result.data.title}</h1>
              {result.data.excerpt ? <p className="lede">{result.data.excerpt}</p> : null}
              {result.data.image_url ? (
                <figure className="blog-cover-frame">
                  <img className="blog-cover" src={result.data.image_url} alt="" />
                </figure>
              ) : null}
              <div className="blog-body">
                {result.data.body.split(/\n{2,}/).map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
            </>
          ) : null}
        </div>
      </main>
      <Footer />
    </>
  );
}
