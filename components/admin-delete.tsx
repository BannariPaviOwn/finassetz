"use client";

import { useActionState, useState } from "react";
import { deleteBlogAction, type AdminFormState } from "@/app/admin/actions";

export function AdminDelete({ id, slug, title }: { id: string; slug: string; title: string }) {
  const [confirming, setConfirming] = useState(false);
  const [state, formAction, pending] = useActionState<AdminFormState, FormData>(deleteBlogAction, null);

  if (!confirming) {
    return (
      <button className="btn btn-line admin-delete" type="button" onClick={() => setConfirming(true)}>
        Delete
      </button>
    );
  }

  return (
    <form className="admin-delete-confirm" action={formAction}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="slug" value={slug} />
      <p className="fine">Delete “{title}”? This cannot be undone.</p>
      {state?.error ? <p className="admin-error">{state.error}</p> : null}
      <button className="btn btn-line admin-delete" type="submit" disabled={pending}>
        {pending ? "Deleting…" : "Confirm delete"}
      </button>
      <button className="btn btn-line" type="button" disabled={pending} onClick={() => setConfirming(false)}>
        Cancel
      </button>
    </form>
  );
}
