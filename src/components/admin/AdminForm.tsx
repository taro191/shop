"use client";

import { startTransition, useActionState, useEffect, useRef, type ReactNode } from "react";
import type { AdminFormState } from "@/app/admin/actions";

export const adminInputClass =
  "w-full rounded-[9px] border border-border bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand disabled:bg-background disabled:text-foreground/70";
export const adminLabelClass = "mb-1.5 block text-[12px] font-semibold text-muted";

/** A form for admin Server Actions that shows the action's error or success message.
 * With `readOnly` (VIEWER admins) every field is disabled and there's no save button.
 * Typed values survive an error. After a successful save, new-password fields are
 * emptied, and `resetOnSuccess` clears the whole form (for "add" forms). */
export function AdminForm({
  action,
  children,
  submitLabel = "บันทึก",
  readOnly = false,
  resetOnSuccess = false,
  className = "flex flex-col gap-4",
}: {
  action: (prev: AdminFormState, formData: FormData) => Promise<AdminFormState>;
  children: ReactNode;
  submitLabel?: string;
  readOnly?: boolean;
  resetOnSuccess?: boolean;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState<AdminFormState, FormData>(action, null);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    const form = formRef.current;
    if (!state?.ok || !form) return;
    if (resetOnSuccess) form.reset();
    else form.querySelectorAll<HTMLInputElement>('input[autocomplete="new-password"]').forEach((el) => (el.value = ""));
  }, [state, resetOnSuccess]);

  return (
    <form
      ref={formRef}
      action={formAction}
      // With only `action`, React resets the form once the action finishes, wiping what was
      // typed whenever it comes back with an error. Submitting through a transition keeps
      // the values; `action` stays as the no-JavaScript fallback.
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
        startTransition(() => formAction(formData));
      }}
    >
      <fieldset disabled={readOnly || pending} className={className}>
        {state?.error && <div className="rounded-lg bg-danger-light px-3.5 py-2.5 text-[12.5px] text-danger">{state.error}</div>}
        {state?.ok && <div className="rounded-lg bg-brand-light px-3.5 py-2.5 text-[12.5px] font-semibold text-brand">{state.ok}</div>}
        {children}
        {!readOnly && (
          <button
            type="submit"
            className="self-start rounded-[10px] bg-brand px-5 py-2.5 text-[13px] font-semibold text-white disabled:opacity-60"
          >
            {pending ? "กำลังบันทึก..." : submitLabel}
          </button>
        )}
      </fieldset>
    </form>
  );
}
