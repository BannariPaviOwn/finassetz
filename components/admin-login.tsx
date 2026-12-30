"use client";

import { useActionState } from "react";
import { loginAdmin, type AdminFormState } from "@/app/admin/actions";

export function AdminLogin() {
  const [state, action, pending] = useActionState<AdminFormState, FormData>(loginAdmin, null);

  return (
    <form className="admin-card admin-login" action={action}>
      <p className="eyebrow">Admin</p>
      <h1>Sign in</h1>
      <p className="fine">Enter the admin password to manage blogs.</p>
      <label>
        Password
        <input type="password" name="password" autoComplete="current-password" required />
      </label>
      {state?.error ? <p className="admin-error">{state.error}</p> : null}
      <button className="btn btn-ink" type="submit" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
