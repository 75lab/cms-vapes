import { type APIRoute } from "astro";
import { prisma } from "../../../server/db.ts";
import { getTokenFromCookie, isAdmin } from "../../../server/auth.ts";

export const GET: APIRoute = async ({ request }) => {
  const auth = getTokenFromCookie(request.headers.get("cookie") ?? undefined);
  if (!auth || !isAdmin(auth.role)) {
    return new Response(JSON.stringify({ error: "Non autenticato" }), { status: 401 });
  }

  const isSuper = auth.role === "SUPERADMIN";
  const myStoreId = isSuper ? null : (auth.storeId ?? null);

  // Lookup manuale (OrderItem.productId non ha FK su Product).
  const allProducts = await prisma.product.findMany({ select: { id: true, ecigReference: true, name: true } });
  const productMap = new Map<string | number, { name: string; ecigReference: string }>();
  for (const p of allProducts) {
    productMap.set(p.ecigReference, { name: p.name, ecigReference: String(p.ecigReference) });
  }

  const whereClause: any = { status: "PAID" };
  if (!isSuper && myStoreId !== null) whereClause.user = { storeId: myStoreId };

  const orders = await prisma.order.findMany({
    where: whereClause,
    include: { user: true, items: true },
    orderBy: { createdAt: "desc" },
  });

  const sales = orders.map((o) => ({
    orderId: o.id,
    total: String(o.total),
    status: o.status as string,
    createdAt: o.createdAt.toISOString(),
    userNome: o.user?.nome ?? "",
    userCognome: o.user?.cognome ?? "",
    fidelityCard: o.user?.fidelityCard,
    items: (o.items || []).map((item) => {
      // Solo se productId è una stringa (ecigReference): cerca nel map. Altrimenti "—".
      const ref = (typeof item.productId === 'string') ? String(item.productId) : "";
      const productInfo = ref ? (productMap.get(ref) ?? null) : null;
      return {
        productName: productInfo?.name ?? (ref || "—"),
        ecigReference: ref ? String(ref) : "—",
        itemPrice: String(item.price),
        quantity: item.quantity,
      };
    }),
  }));

  return new Response(JSON.stringify({ sales }), {
    headers: { "Content-Type": "application/json" },
  });
};
