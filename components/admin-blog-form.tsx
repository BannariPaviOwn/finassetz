"use client";

import { useActionState, useState } from "react";
import { createBlogAction, updateBlogAction, type AdminFormState } from "@/app/admin/actions";
import { slugify, type Blog } from "@/lib/supabase";

export function AdminBlogForm({ blog }: { blog?: Blog }) {
  const action = blog ? updateBlogAction : createBlogAction;
  const [state, formAction, pending] = useActionState<AdminFormState, FormData>(action, null);
  const [title, setTitle] = useState(blog?.title ?? "");
  const [slug, setSlug] = useState(blog?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(blog?.slug));
  const [preview, setPreview] = useState(blog?.image_url ?? "");
  const [removeImage, setRemoveImage] = useState(false);

  return (
    <form className="admin-card admin-form" action={formAction}>
      {blog ? <input type="hidden" name="id" value={blog.id} /> : null}
      <h2>{blog ? "Edit blog" : "Add a blog"}</h2>
      <label>
        Title
        <input
          name="title"
          value={title}
          onChange={(event) => {
            const next = event.target.value;
            setTitle(next);
            if (!slugTouched) setSlug(slugify(next));
          }}
          required
        />
      </label>
      <label>
        Slug
        <input
          name="slug"
          value={slug}
          onChange={(event) => {
            setSlugTouched(true);
            setSlug(event.target.value);
          }}
          required
        />
      </label>
      <label>
        Excerpt
        <textarea name="excerpt" rows={2} defaultValue={blog?.excerpt ?? ""} />
      </label>
      <label>
        Cover image
        <input
          type="file"
          name="image"
          accept="image/jpeg,image/png,image/webp,image/gif"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (!file) {
              setPreview(removeImage ? "" : blog?.image_url ?? "");
              return;
            }
            setRemoveImage(false);
            setPreview(URL.createObjectURL(file));
          }}
        />
      </label>
      <p className="fine">JPG, PNG, WebP, or GIF. Maximum 5 MB.</p>
      {preview ? <img className="admin-image-preview" src={preview} alt="" /> : null}
      {blog?.image_url ? (
        <label className="admin-check">
          <input
            type="checkbox"
            name="remove_image"
            checked={removeImage}
            onChange={(event) => {
              const checked = event.target.checked;
              setRemoveImage(checked);
              if (checked) setPreview("");
              else setPreview(blog.image_url);
            }}
          />
          Remove current image
        </label>
      ) : null}
      <label>
        Body
        <textarea name="body" rows={8} defaultValue={blog?.body ?? ""} required />
      </label>
      <label className="admin-check">
        <input type="checkbox" name="published" defaultChecked={blog?.published ?? false} />
        Published
      </label>
      {state?.error ? <p className="admin-error">{state.error}</p> : null}
      <div className="admin-form-actions">
        <button className="btn btn-ink" type="submit" disabled={pending}>
          {pending ? "Saving…" : blog ? "Save changes" : "Create blog"}
        </button>
        {blog ? (
          <a className="btn btn-line" href="/admin">
            Cancel
          </a>
        ) : null}
      </div>
    </form>
  );
}
