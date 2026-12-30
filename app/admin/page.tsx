import type { Metadata } from "next";
import { Footer } from "@/components/content";
import { Header } from "@/components/header";
import { AdminBlogForm } from "@/components/admin-blog-form";
import { AdminDelete } from "@/components/admin-delete";
import { AdminLogin } from "@/components/admin-login";
import { SetupNotice } from "@/components/setup-notice";
import { logoutAdmin } from "@/app/admin/actions";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { getAdminBlog, listAdminBlogs } from "@/lib/blogs";
import { isAdminConfigured, missingAdminEnv } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin · FinAssetZ",
  robots: { index: false, follow: false },
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; error?: string }>;
}) {
  const params = await searchParams;
  const configured = isAdminConfigured();
  const authenticated = configured ? await isAdminAuthenticated() : false;

  return (
    <>
      <Header />
      <main className="admin-page">
        <div className="wrap">
          {!configured ? (
            <SetupNotice
              title="Admin is not ready"
              message="Add the Supabase keys and ADMIN_PASSWORD to .env.local, run the SQL in supabase/blogs.sql, then restart the site."
              missing={missingAdminEnv()}
            />
          ) : !authenticated ? (
            <AdminLogin />
          ) : (
            <AdminDashboard editId={params.edit} error={params.error} />
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}

async function AdminDashboard({ editId, error }: { editId?: string; error?: string }) {
  const listed = await listAdminBlogs();
  const editing = editId ? await getAdminBlog(editId) : null;
  const blog = editing?.ok ? editing.data : null;

  return (
    <div className="admin-layout">
      <div className="admin-head">
        <div>
          <p className="eyebrow">Admin</p>
          <h1>Blogs</h1>
          <p className="fine">Create, edit, or delete posts. Unpublished posts stay off the public site.</p>
        </div>
        <form action={logoutAdmin}>
          <button className="btn btn-line" type="submit">
            Sign out
          </button>
        </form>
      </div>

      {error ? <p className="admin-error">{error}</p> : null}
      {editing && !editing.ok ? <p className="admin-error">{editing.message}</p> : null}
      {editing?.ok && !blog ? <p className="admin-error">That blog could not be found.</p> : null}

      <AdminBlogForm blog={blog ?? undefined} />

      <section className="admin-card">
        <h2>Existing blogs</h2>
        {!listed.ok ? (
          <p className="admin-error">{listed.message}</p>
        ) : listed.data.length === 0 ? (
          <p className="fine">No blogs yet.</p>
        ) : (
          <ul className="admin-list">
            {listed.data.map((item) => (
              <li key={item.id}>
                <div className="admin-list-main">
                  {item.image_url ? <img className="admin-list-thumb" src={item.image_url} alt="" /> : null}
                  <div>
                    <strong>{item.title}</strong>
                    <p className="fine">
                      /{item.slug} · {item.published ? "Published" : "Draft"} · {formatDate(item.updated_at)}
                    </p>
                  </div>
                </div>
                <div className="admin-row-actions">
                  <a className="btn btn-line" href={`/admin?edit=${item.id}`}>
                    Edit
                  </a>
                  <AdminDelete id={item.id} slug={item.slug} title={item.title} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
