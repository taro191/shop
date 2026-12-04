"use client";

import { useEffect } from "react";

/**
 * The hosting's web application firewall (ModSecurity rule 1055182010, "React2Shell"
 * CVE-2025-55182) rejects any POST body containing `$@`. React puts that text in the
 * hidden `$ACTION_*` inputs it server-renders into `useActionState` forms so they work
 * before JavaScript loads, and once hydrated it still sends them along with the form.
 * They're not needed when JavaScript submits the form, so disable them just before
 * React reads the form: this capture listener on `document` runs ahead of React's own
 * listener on the root, and disabled inputs are left out of the FormData.
 */
export function StripActionFallbackFields() {
  useEffect(() => {
    function onSubmit(event: Event) {
      if (!(event.target instanceof HTMLFormElement)) return;
      event.target.querySelectorAll<HTMLInputElement>('input[name^="$ACTION"]').forEach((input) => {
        input.disabled = true;
      });
    }
    document.addEventListener("submit", onSubmit, true);
    return () => document.removeEventListener("submit", onSubmit, true);
  }, []);
  return null;
}
