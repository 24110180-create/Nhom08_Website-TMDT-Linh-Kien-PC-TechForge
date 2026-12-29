"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Boxes,
  ClipboardList,
  FileCheck2,
  Package,
  Plus,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { VerifyDocumentClient } from "@/components/documents/verify-document-client";
import { formatVnd } from "@/lib/security";

interface OpsProduct {
  id: string;
  sku: string;
  name: string;
  brand: string;
  price: number;
  stock: number;
  categoryCode: string;
  isActive: boolean;
  specs: Record<string, unknown>;
}

interface OpsOrder {
  id: string;
  orderCode: string;
  status: "PENDING" | "CONFIRMED" | "SHIPPING" | "COMPLETED" | "CANCELLED";
  totalAmount: number;
  province: string;
  distanceKm: number;
  customerName: string;
  itemCount: number;
  paymentMethod: string | null;
  paymentStatus: string | null;
  createdAt: string;
}

interface InventorySummary {
  totalProducts: number;
  outOfStock: number;
  lowStockCount: number;
  pendingOrders: number;
  confirmedOrders: number;
}

export function OperationsConsole({
  userName,
  userRole,
}: {
  userName: string;
  userRole: string;
}) {
  const [tab, setTab] = useState<"inventory" | "products" | "orders" | "verify">("inventory");
  const [summary, setSummary] = useState<InventorySummary | null>(null);
  const [lowStock, setLowStock] = useState<Array<{ id: string; sku: string; name: string; stock: number; categoryCode: string; price: number }>>([]);
  const [products, setProducts] = useState<OpsProduct[]>([]);
  const [orders, setOrders] = useState<OpsOrder[]>([]);
  const [prodSearch, setProdSearch] = useState("");
  const [orderFilter, setOrderFilter] = useState("ALL");

  // Form thêm linh kiện mới kèm specs chuẩn hóa
  const [showAddForm, setShowAddForm] = useState(false);
  const [newSku, setNewSku] = useState("");
  const [newName, setNewName] = useState("");
  const [newBrand, setNewBrand] = useState("ASUS");
  const [newCategory, setNewCategory] = useState("CPU");
  const [newPrice, setNewPrice] = useState("5000000");
  const [newStock, setNewStock] = useState("10");
  const [newSocket, setNewSocket] = useState("LGA1700");
  const [newRamType, setNewRamType] = useState("DDR5");
  const [newTdp, setNewTdp] = useState("65");
  const [newWattage, setNewWattage] = useState("");

  async function refreshAll() {
    const [invRes, prodRes, ordRes] = await Promise.all([
      fetch("/api/admin/operations/inventory", { credentials: "include" }),
      fetch(`/api/admin/operations/products?q=${encodeURIComponent(prodSearch)}`, { credentials: "include" }),
      fetch(`/api/admin/operations/orders?status=${encodeURIComponent(orderFilter)}`, { credentials: "include" }),
    ]);
    if (invRes.ok) {
      const j = (await invRes.json()) as { data?: { summary: InventorySummary; lowStockItems: typeof lowStock } };
      if (j.data) {
        setSummary(j.data.summary);
        setLowStock(j.data.lowStockItems);
      }
    }
    if (prodRes.ok) {
      const j = (await prodRes.json()) as { data?: { products: OpsProduct[] } };
      if (j.data) setProducts(j.data.products);
    }
    if (ordRes.ok) {
      const j = (await ordRes.json()) as { data?: { orders: OpsOrder[] } };
      if (j.data) setOrders(j.data.orders);
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      void refreshAll();
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderFilter]);

  async function handleStockBump(id: string, stock: number) {
    const res = await fetch("/api/admin/operations/products", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ id, stock }),
    });
    if (res.ok) {
      toast.success("Đã cập nhật tồn kho & ghi Audit Log.");
      void refreshAll();
    } else {
      toast.error("Cập nhật tồn kho thất bại.");
    }
  }

  async function handleOrderStatus(id: string, status: OpsOrder["status"]) {
    const res = await fetch("/api/admin/operations/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      toast.success(`Đã chuyển trạng thái đơn sang ${status}.`);
      void refreshAll();
    } else {
      toast.error("Không thể cập nhật trạng thái đơn.");
    }
  }

  async function handleAddProduct(e: React.FormEvent) {
    e.preventDefault();
    const specs: Record<string, unknown> = {};
    if (newSocket) specs.socket = newSocket;
    if (newRamType) specs.ramType = newRamType;
    if (newTdp) specs.tdp = Number(newTdp);
    if (newWattage) specs.wattage = Number(newWattage);

    const res = await fetch("/api/admin/operations/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        categoryCode: newCategory,
        sku: newSku,
        name: newName,
        brand: newBrand,
        price: Number(newPrice),
        stock: Number(newStock),
        description: `Linh kiện ${newBrand} chính hãng do bộ phận vận hành thêm mới.`,
        specs,
      }),
    });
    const json = (await res.json()) as { success: boolean; error?: string };
    if (!res.ok || !json.success) {
      toast.error(json.error ?? "Thêm sản phẩm thất bại.");
      return;
    }
    toast.success("Đã thêm linh kiện mới vào kho!");
    setShowAddForm(false);
    setNewSku("");
    setNewName("");
    void refreshAll();
  }

  const menu = [
    { id: "inventory" as const, label: "Tổng quan & Cảnh báo kho", icon: AlertTriangle },
    { id: "products" as const, label: "Quản lý Linh kiện & Specs", icon: Boxes },
    { id: "orders" as const, label: "Duyệt Đơn hàng", icon: ClipboardList },
    { id: "verify" as const, label: "Tra cứu Chứng từ PDF", icon: FileCheck2 },
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Dark Compact Sapo/Haravan Sidebar */}
      <aside className="lg:col-span-3">
        <div className="rounded-2xl bg-slate-900 p-4 text-white shadow-sm">
          <div className="border-b border-slate-800 pb-4">
            <p className="inline-flex items-center gap-2 text-xs font-extrabold text-emerald-400">
              <Package className="h-4 w-4" />
              VẬN HÀNH KHO &amp; ĐƠN
            </p>
            <p className="mt-1 text-sm font-bold">{userName}</p>
            <p className="font-mono text-[10px] text-slate-400">Role: {userRole}</p>
          </div>
          <nav className="mt-3 space-y-1">
            {menu.map((m) => {
              const Icon = m.icon;
              const active = tab === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setTab(m.id)}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition-all ${
                    active ? "bg-[#E11D48] text-white" : "text-slate-300 hover:bg-slate-800"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {m.label}
                </button>
              );
            })}
          </nav>
          <p className="mt-5 rounded-lg bg-slate-800/80 p-2.5 text-[10px] text-slate-400">
            Phân quyền bảo mật: Menu BI Dashboard, Lợi nhuận ròng &amp; Quản trị User được ẩn đối với STAFF.
          </p>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="space-y-5 lg:col-span-9">
        {tab === "inventory" && (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "Tổng SKU đang bán", val: summary?.totalProducts ?? 0, tone: "bg-white text-[#0F172A]" },
                { label: "Sắp hết (≤10)", val: summary?.lowStockCount ?? 0, tone: "bg-amber-50 text-amber-900 border-amber-200" },
                { label: "Đơn chờ duyệt", val: summary?.pendingOrders ?? 0, tone: "bg-rose-50 text-rose-900 border-rose-200" },
                { label: "Đã xác nhận", val: summary?.confirmedOrders ?? 0, tone: "bg-emerald-50 text-emerald-900 border-emerald-200" },
              ].map((card) => (
                <div key={card.label} className={`rounded-xl border border-[#E2E8F0] p-4 ${card.tone}`}>
                  <p className="text-[11px] opacity-80">{card.label}</p>
                  <p className="mt-1 font-mono text-2xl font-extrabold tabular-nums">{card.val}</p>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
              <h2 className="text-sm font-extrabold text-[#0F172A]">Cảnh báo linh kiện tồn kho thấp</h2>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[520px] text-left text-xs">
                  <thead className="border-b border-slate-200 bg-[#F8FAFC] text-[10px] uppercase text-[#475569]">
                    <tr>
                      <th className="px-3 py-2">SKU</th>
                      <th className="px-3 py-2">Sản phẩm</th>
                      <th className="px-3 py-2">Giá bán</th>
                      <th className="px-3 py-2">Tồn</th>
                      <th className="px-3 py-2 text-right">Nhập nhanh</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {lowStock.map((it) => (
                      <tr key={it.id}>
                        <td className="px-3 py-2 font-mono text-[11px] text-[#475569]">{it.sku}</td>
                        <td className="px-3 py-2 font-semibold text-[#0F172A]">{it.name}</td>
                        <td className="px-3 py-2 font-mono">{formatVnd(it.price)}</td>
                        <td className="px-3 py-2">
                          <span className="rounded bg-amber-100 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-900">
                            {it.stock}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-right">
                          <button
                            type="button"
                            onClick={() => void handleStockBump(it.id, it.stock + 15)}
                            className="rounded-lg bg-slate-900 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-[#10B981]"
                          >
                            +15 SP
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {tab === "products" && (
          <div className="space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={prodSearch}
                  onChange={(e) => setProdSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") void refreshAll();
                  }}
                  placeholder="Tìm SKU, tên linh kiện, hãng..."
                  className="h-9 w-full rounded-lg border border-slate-200 bg-[#F8FAFC] pr-3 pl-9 text-xs"
                />
              </div>
              <button
                type="button"
                onClick={() => setShowAddForm((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#E11D48] px-3.5 py-2 text-xs font-bold text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                Thêm linh kiện
              </button>
            </div>

            {showAddForm && (
              <form onSubmit={handleAddProduct} className="grid gap-3 rounded-xl border border-rose-200 bg-rose-50/40 p-4 sm:grid-cols-3">
                <input required placeholder="Mã SKU (vd: CPU-I5-14500)" value={newSku} onChange={(e) => setNewSku(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs" />
                <input required placeholder="Tên sản phẩm" value={newName} onChange={(e) => setNewName(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs sm:col-span-2" />
                <select value={newCategory} onChange={(e) => setNewCategory(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs">
                  {["CPU", "MAINBOARD", "RAM", "VGA", "SSD", "PSU", "CASE", "COOLER", "MONITOR", "KEYBOARD", "MOUSE"].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <input required placeholder="Hãng" value={newBrand} onChange={(e) => setNewBrand(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs" />
                <input required type="number" placeholder="Giá bán" value={newPrice} onChange={(e) => setNewPrice(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs" />
                <input type="number" placeholder="Tồn kho" value={newStock} onChange={(e) => setNewStock(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs" />
                <input placeholder="socket (LGA1700/AM5)" value={newSocket} onChange={(e) => setNewSocket(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs" />
                <input placeholder="ramType (DDR4/DDR5)" value={newRamType} onChange={(e) => setNewRamType(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs" />
                <input type="number" placeholder="tdp (W)" value={newTdp} onChange={(e) => setNewTdp(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs" />
                <input type="number" placeholder="wattage PSU (W)" value={newWattage} onChange={(e) => setNewWattage(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs" />
                <button type="submit" className="rounded-lg bg-slate-900 py-2 text-xs font-bold text-white hover:bg-[#E11D48]">
                  Lưu sản phẩm
                </button>
              </form>
            )}

            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead className="border-b border-slate-200 bg-[#F8FAFC] text-[10px] uppercase text-[#475569]">
                  <tr>
                    <th className="px-3 py-2">SKU / Loại</th>
                    <th className="px-3 py-2">Tên sản phẩm</th>
                    <th className="px-3 py-2">Giá bán</th>
                    <th className="px-3 py-2">Tồn kho</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products.slice(0, 40).map((p) => (
                    <tr key={p.id}>
                      <td className="px-3 py-2">
                        <p className="font-mono text-[11px] font-bold">{p.sku}</p>
                        <p className="font-mono text-[10px] text-[#E11D48]">{p.categoryCode}</p>
                      </td>
                      <td className="px-3 py-2 font-semibold text-[#0F172A]">{p.name}</td>
                      <td className="px-3 py-2 font-mono font-bold">{formatVnd(p.price)}</td>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold">{p.stock}</span>
                          <button
                            type="button"
                            onClick={() => void handleStockBump(p.id, p.stock + 5)}
                            className="rounded border border-slate-200 px-1.5 py-0.5 text-[10px] hover:border-emerald-400"
                          >
                            +5
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "orders" && (
          <div className="space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-[#0F172A]">Quản lý &amp; Duyệt Đơn hàng</h2>
              <select
                value={orderFilter}
                onChange={(e) => setOrderFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold"
              >
                <option value="ALL">Tất cả trạng thái</option>
                <option value="PENDING">PENDING</option>
                <option value="CONFIRMED">CONFIRMED</option>
                <option value="SHIPPING">SHIPPING</option>
                <option value="COMPLETED">COMPLETED</option>
                <option value="CANCELLED">CANCELLED</option>
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead className="border-b border-slate-200 bg-[#F8FAFC] text-[10px] uppercase text-[#475569]">
                  <tr>
                    <th className="px-3 py-2">Mã đơn</th>
                    <th className="px-3 py-2">Khách / Tỉnh</th>
                    <th className="px-3 py-2">Tổng tiền</th>
                    <th className="px-3 py-2">Thanh toán</th>
                    <th className="px-3 py-2">Cập nhật trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orders.slice(0, 40).map((o) => (
                    <tr key={o.id}>
                      <td className="px-3 py-2 font-mono font-bold text-[#0F172A]">{o.orderCode}</td>
                      <td className="px-3 py-2">
                        <p className="font-semibold">{o.customerName}</p>
                        <p className="text-[10px] text-[#475569]">{o.province} ({o.distanceKm} km)</p>
                      </td>
                      <td className="px-3 py-2 font-mono font-bold text-[#E11D48]">{formatVnd(o.totalAmount)}</td>
                      <td className="px-3 py-2 font-mono text-[10px]">{o.paymentMethod} · {o.paymentStatus}</td>
                      <td className="px-3 py-2">
                        <select
                          value={o.status}
                          onChange={(e) => void handleOrderStatus(o.id, e.target.value as OpsOrder["status"])}
                          className="rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono text-[11px] font-bold"
                        >
                          {["PENDING", "CONFIRMED", "SHIPPING", "COMPLETED", "CANCELLED"].map((st) => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "verify" && <VerifyDocumentClient />}
      </div>
    </div>
  );
}
