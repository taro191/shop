import { saveCatalogItemAction } from "@/app/admin/actions";
import { AdminForm, adminInputClass, adminLabelClass } from "@/components/admin/AdminForm";
import { PRODUCT_CATEGORIES, PRODUCT_UNITS } from "@/lib/constants";

type Item = {
  id: string;
  barcode: string | null;
  name: string;
  brand: string | null;
  category: string;
  unit: string;
  size: string | null;
  imageUrl: string | null;
  groupKey: string | null;
};

/** Edit (or, without `item`, create) a shared-catalog item. */
export function CatalogItemForm({ item, readOnly }: { item?: Item; readOnly: boolean }) {
  // Keep an unusual stored unit selectable.
  const units = item && !PRODUCT_UNITS.includes(item.unit) ? [item.unit, ...PRODUCT_UNITS] : PRODUCT_UNITS;
  return (
    <AdminForm action={saveCatalogItemAction} readOnly={readOnly} submitLabel={item ? "บันทึก" : "เพิ่มสินค้า"}>
      <input type="hidden" name="id" value={item?.id ?? ""} />
      <Text label="ชื่อสินค้า" name="name" value={item?.name} required />
      <div className="grid gap-4 sm:grid-cols-2">
        <Text label="บาร์โค้ด" name="barcode" value={item?.barcode} />
        <Text label="ยี่ห้อ" name="brand" value={item?.brand} />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className={adminLabelClass}>หมวดหมู่</label>
          <select name="category" defaultValue={item?.category} className={adminInputClass}>
            {PRODUCT_CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label className={adminLabelClass}>หน่วย</label>
          <select name="unit" defaultValue={item?.unit} className={adminInputClass}>
            {units.map((u) => (
              <option key={u}>{u}</option>
            ))}
          </select>
        </div>
        <Text label="ขนาด (เช่น 250 ก.)" name="size" value={item?.size} />
      </div>
      <Text label="ลิงก์รูปสินค้า (https://...)" name="imageUrl" value={item?.imageUrl} />
      <Text
        label="รหัสกลุ่มขนาด — ใส่รหัสเดียวกันให้สินค้าเดียวกันคนละขนาด (ว่าง = ไม่มีกลุ่ม)"
        name="groupKey"
        value={item?.groupKey}
      />
    </AdminForm>
  );
}

function Text({ label, name, value, required }: { label: string; name: string; value?: string | null; required?: boolean }) {
  return (
    <div>
      <label className={adminLabelClass}>{label}</label>
      <input name={name} defaultValue={value ?? ""} required={required} className={adminInputClass} />
    </div>
  );
}
