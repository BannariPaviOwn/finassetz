"use client";

import { deleteBlogAction } from "@/app/admin/actions";

export function AdminDelete({ id, slug, title }: { id: string; slug: string; title: string }) {
  return (
    <form
      action={deleteBlogAction}
      onSubmit={(event) => {
        if (!window.confirm(`Delete “${title}”? This cannot be undone.`)) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="slug" value={slug} />
      <button className="btn btn-line admin-delete" type="submit">
        Delete
      </button>
    </form>
  );
}
