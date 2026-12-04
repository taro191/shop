"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { deleteCatalogItemAction } from "@/app/admin/actions";

/** Delete button for a shared-catalog item that asks for a second click before deleting,
 * since a deleted item can't be brought back. */
export function DeleteCatalogItemForm({ id, name }: { id: string; name: string }) {
  const [confirming, setConfirming] = useState(false);
  return (
    <form action={deleteCatalogItemAction} className="rounded-2xl border border-danger/30 bg-white p-5">
      <input type="hidden" name="id" value={id} />
      {confirming ? (
        <>
          <p className="mb-3 text-[12.5px] font-semibold text-danger">
            ลบ &quot;{name}&quot; ออกจากคลังกลางถาวร? กู้คืนไม่ได้ (สินค้าที่ร้านค้าเพิ่มไปแล้วไม่ถูกลบ)
          </p>
          <ConfirmButtons onCancel={() => setConfirming(false)} />
        </>
      ) : (
        <>
          <p className="mb-3 text-[12.5px] text-muted">ลบออกจากคลังกลาง (สินค้าที่ร้านค้าเพิ่มไปแล้วไม่ถูกลบ)</p>
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="rounded-[10px] border border-danger px-4 py-2 text-[13px] font-semibold text-danger"
          >
            ลบสินค้านี้
          </button>
        </>
      )}
    </form>
  );
}

function ConfirmButtons({ onCancel }: { onCancel: () => void }) {
  const { pending } = useFormStatus();
  return (
    <div className="flex gap-2">
      <button
        type="submit"
        disabled={pending}
        className="rounded-[10px] bg-danger px-4 py-2 text-[13px] font-semibold text-white disabled:opacity-60"
      >
        {pending ? "กำลังลบ..." : "ยืนยันลบ"}
      </button>
      <button
        type="button"
        onClick={onCancel}
        disabled={pending}
        className="rounded-[10px] border border-border px-4 py-2 text-[13px] font-semibold text-foreground disabled:opacity-60"
      >
        ยกเลิก
      </button>
    </div>
  );
}
