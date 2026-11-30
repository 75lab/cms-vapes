import { t as __exportAll } from "./rolldown-runtime_782esTHO.mjs";
import { a as prismaDto, i as prisma } from "./db_BnmVzzAw.mjs";
import { i as getProduct, l as updateProduct, n as deleteProduct, o as listProducts, t as createProduct } from "./products_BFuyc-56.mjs";
import { a as deleteAdmin, c as listStores, d as updateAdmin, f as updateCustomer, n as createStore, o as deleteCustomer, p as updateStore, r as createUser, s as listCustomers, t as createCustomer } from "./stores_DszI2_Yv.mjs";
import { n as isAdmin, t as getTokenFromCookie } from "./auth_CEWMCcuY.mjs";
import { Prisma } from "@prisma/client";
// src/server/api/orders.ts
async function createOrder(userId, items) {
	if (!Array.isArray(items) || items.length === 0) throw new Error("Nessun articolo");
	const user = await prisma.user.findUnique({
		where: { id: userId },
		select: {
			storeId: true,
			store: { select: { ecigId: true } }
		}
	});
	if (!user) throw new Error("Utente non trovato");
	const products = await prisma.product.findMany({
		where: { OR: items.flatMap((i) => [i.ecigReference ? { ecigReference: i.ecigReference } : {}, i.productId !== void 0 && i.productId > 0 ? { id: i.productId } : {}].filter(Boolean)) },
		include: {
			inventory: true,
			store: true
		}
	});
	const byRef = new Map(products.map((p) => [String(p.ecigReference ?? ""), p]));
	const byId = new Map(products.map((p) => [p.id, p]));
	let total = Prisma.Decimal(0);
	for (const item of items) {
		const product = byRef.get(String(item.ecigReference ?? "")) || (item.productId !== void 0 ? byId.get(item.productId) : null);
		if (!product) throw new Error(`Prodotto ${item.ecigReference ?? item.productId} non valido`);
		const invForStore = product.inventory?.find((inv) => inv.ecigId === user.store?.ecigId);
		if ((invForStore?.stock ?? 0) - item.quantity < 0) throw new Error(`Giacenza insufficiente per ${product.name} (richiesti ${item.quantity}, disponibili ${invForStore?.stock ?? 0})`);
		total = total.add(Prisma.Decimal(String(product.price)).mul(item.quantity));
	}
	const created = await prisma.order.create({ data: {
		userId,
		total,
		items: { create: items.map((item) => {
			const product = byRef.get(String(item.ecigReference ?? "")) || (item.productId !== void 0 ? byId.get(item.productId) : null);
			if (!product || !product.ecigReference) throw new Error(`Prodotto ${item.ecigReference ?? item.productId} non valido`);
			return {
				productId: product.ecigReference,
				quantity: item.quantity,
				price: product.price
			};
		}) }
	} });
	for (const item of items) {
		const product = byRef.get(String(item.ecigReference ?? "")) || (item.productId !== void 0 ? byId.get(item.productId) : null);
		if (!product || !product.ecigReference) throw new Error(`Prodotto ${item.ecigReference ?? item.productId} non valido`);
		if (product.inventory?.find((inv) => inv.ecigId === user.store?.ecigId)) await prisma.storeInventory.updateMany({
			where: {
				productId: product.id,
				ecigId: user.store.ecigId
			},
			data: { stock: { decrement: item.quantity } }
		});
		else throw new Error(`Nessuna giacenza registrata per ${product.name} nello store dell'utente`);
	}
	return created;
}
async function listOrders(userId) {
	return prisma.order.findMany({
		where: { userId },
		include: { items: { include: { product: true } } },
		orderBy: { createdAt: "desc" }
	});
}
// src/server/api/profilo.ts
async function getProfile(userId) {
	const user = await prisma.user.findUnique({
		where: { id: userId },
		select: {
			nome: true,
			cognome: true,
			telefono: true,
			fidelityCard: true
		}
	});
	if (!user) throw new Error("Utente non trovato");
	return {
		nome: user.nome,
		cognome: user.cognome,
		telefono: user.telefono,
		fidelityCard: user.fidelityCard
	};
}
async function updateProfile(userId, nome, cognome, telefono, email) {
	const updated = await prisma.user.update({
		where: { id: userId },
		data: {
			nome,
			cognome,
			telefono,
			email
		}
	});
	return {
		nome: updated.nome,
		cognome: updated.cognome,
		telefono: updated.telefono
	};
}
// src/server/api/content.ts
function generateSlug(title) {
	return title.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
async function listContent(filter) {
	const where = {};
	if (filter.type !== void 0) where.type = filter.type;
	if (filter.published !== void 0 && typeof filter.published === "boolean") where.published = filter.published;
	return await prisma.content.findMany({
		where,
		orderBy: { createdAt: "desc" },
		select: {
			id: true,
			title: true,
			slug: true,
			type: true,
			published: true,
			createdAt: true,
			updatedAt: true
		}
	});
}
async function getContent(id) {
	return await prisma.content.findUnique({ where: { id } });
}
async function createContent(authorId, input) {
	const slug = input.slug || generateSlug(input.title);
	return await prisma.content.create({ data: {
		authorId,
		type: input.type ?? "ARTICLE",
		title: input.title,
		slug,
		body: input.body ?? null,
		published: input.published ?? false
	} });
}
async function updateContent(id, input) {
	const existing = await prisma.content.findUnique({ where: { id } });
	if (!existing) return null;
	const slug = input.slug || generateSlug(input.title);
	if (await prisma.content.findFirst({ where: {
		slug,
		id: { not: id }
	} })) return null;
	return await prisma.content.update({
		where: { id },
		data: {
			title: input.title,
			slug,
			body: input.body ?? null,
			published: input.published ?? false,
			type: input.type ?? existing.type
		}
	});
}
async function deleteContent(id) {
	await prisma.content.delete({ where: { id } });
}
// src/server/api/handlers.ts
function readCookie(req) {
	return req.headers.get("cookie") ?? void 0;
}
function parseId(pathname, ...patterns) {
	for (const re of patterns) {
		const m = pathname.match(re);
		if (m) return Number(m[1]);
	}
	return null;
}
var GET = async (ctx) => {
	const path = ctx.url.pathname;
	if (path === "/api/orders") {
		const auth = getTokenFromCookie(readCookie(ctx.request));
		if (!auth) return Response.json({ error: "Non autenticato" }, { status: 401 });
		return Response.json({ orders: await prismaDto(listOrders(auth.sub)) });
	}
	if (path === "/api/stores") {
		const auth = getTokenFromCookie(readCookie(ctx.request));
		if (!auth || !isAdmin(auth.role)) return Response.json({ error: "Admin richiesto" }, { status: 403 });
		return Response.json({ stores: await listStores() });
	}
	if (path === "/api/public-stores") return Response.json(await listStores());
	if (path === "/api/customers") {
		const auth = getTokenFromCookie(readCookie(ctx.request));
		if (!auth || !isAdmin(auth.role)) return Response.json({ error: "Admin richiesto" }, { status: 403 });
		return Response.json({ customers: await listCustomers(auth) });
	}
	if (path === "/api/content") {
		const auth = getTokenFromCookie(readCookie(ctx.request));
		if (!auth || !isAdmin(auth.role)) return Response.json({ error: "Admin richiesto" }, { status: 403 });
		const { searchParams } = ctx.url;
		return Response.json(await listContent({
			type: searchParams.get("type") ?? void 0,
			published: searchParams.get("published") !== null ? searchParams.get("published") === "true" : void 0
		}));
	}
	if (path === "/api/profilo") {
		const auth = getTokenFromCookie(readCookie(ctx.request));
		if (!auth) return Response.json({ error: "Non autenticato" }, { status: 401 });
		return Response.json(await getProfile(auth.sub));
	}
	if (path.startsWith("/api/content/")) {
		const id = parseId(path, /^\/api\/content\/(\d+)$/);
		if (id) {
			const content = await getContent(id);
			if (!content) return Response.json({ error: "Non trovato" }, { status: 404 });
			return Response.json(content);
		}
	}
	const id = parseId(path, /^\/api\/products\/(\d+)$/, /^\/api\/stores\/(\d+)$/, /^\/api\/customers\/(\d+)$/);
	if (id) {
		const product = await getProduct(id);
		if (!product) return Response.json({ error: "Non trovato" }, { status: 404 });
		return Response.json(product);
	}
	const { searchParams } = ctx.url;
	const whereId = searchParams.get("where[id]");
	if (whereId) {
		const id = Number(whereId);
		const prod = await prisma.product.findUnique({
			where: { id },
			include: {
				category: true,
				store: true,
				inventory: { include: { store: true } }
			}
		});
		return Response.json({ products: prod ? [prod] : [] });
	}
	const whereRef = searchParams.get("where[ecigReference]");
	if (whereRef) {
		const prod = await prisma.product.findUnique({
			where: { ecigReference: whereRef },
			include: {
				category: true,
				store: true,
				inventory: { include: { store: true } }
			}
		});
		if (searchParams.get("checkStock") === "1") {
			const auth = getTokenFromCookie(readCookie(ctx.request));
			if (auth && auth.sub) {
				const user = await prisma.user.findUnique({
					where: { id: auth.sub },
					select: {
						storeId: true,
						store: { select: { ecigId: true } }
					}
				});
				if (user) {
					if (((prod?.inventory?.find((inv) => inv.ecigId === user.store?.ecigId))?.stock ?? 0) - (Number(searchParams.get("qty")) || 1) < 0) return Response.json({
						products: prod ? [prod] : [],
						stockError: `Giacenza insufficiente per ${prod?.name || "prodotto"}`
					}, { status: 409 });
				}
			}
		}
		return Response.json({ products: prod ? [prod] : [] });
	}
	return Response.json(await prisma.product.findMany({
		where: searchParams.get("categoryId") ? { categoryId: Number(searchParams.get("categoryId")) } : {},
		skip: (Number(searchParams.get("page") ?? 1) - 1) * Number(searchParams.get("limit") ?? 12),
		take: Math.min(100, Number(searchParams.get("limit") ?? 12)),
		orderBy: { id: "desc" },
		select: {
			id: true,
			name: true,
			price: true,
			categoryId: true,
			imageUrl: true
		}
	}).then((products) => ({ products })));
};
var POST = async (ctx) => {
	const path = ctx.url.pathname;
	if (path === "/api/orders") {
		const auth = getTokenFromCookie(readCookie(ctx.request));
		if (!auth) return Response.json({ error: "Non autenticato" }, { status: 401 });
		const body = await ctx.request.json();
		return Response.json(await prismaDto(createOrder(auth.sub, body.items)), { status: 201 });
	}
	if (path === "/api/stores") {
		const auth = getTokenFromCookie(readCookie(ctx.request));
		if (!auth || auth.role !== "SUPERADMIN") return Response.json({ error: "Solo super admin" }, { status: 403 });
		const body = await ctx.request.json();
		return Response.json(await createStore(body), { status: 201 });
	}
	if (path === "/api/customers") {
		const auth = getTokenFromCookie(readCookie(ctx.request));
		if (!auth || auth.role !== "SUPERADMIN") return Response.json({ error: "Solo super admin" }, { status: 403 });
		const body = await ctx.request.json();
		return Response.json(await createCustomer(body), { status: 201 });
	}
	if (path === "/api/users") {
		const auth = getTokenFromCookie(readCookie(ctx.request));
		if (!auth || auth.role !== "SUPERADMIN") return Response.json({ error: "Solo super admin" }, { status: 403 });
		const body = await ctx.request.json();
		return Response.json(await createUser(body), { status: 201 });
	}
	if (path === "/api/content") {
		const auth = getTokenFromCookie(readCookie(ctx.request));
		if (!auth || !isAdmin(auth.role)) return Response.json({ error: "Admin richiesto" }, { status: 403 });
		const body = await ctx.request.json();
		return Response.json(await createContent(auth.sub, body), { status: 201 });
	}
	if (path === "/api/sync-negozi") {
		const auth = getTokenFromCookie(readCookie(ctx.request));
		if (!auth || !isAdmin(auth.role)) return Response.json({ error: "Admin richiesto" }, { status: 403 });
		const baseUrl = process.env.ECIG360_BASE_URL ?? "https://api.ecig360.net";
		const apiKey = process.env.ECIG360_API_KEY;
		if (!apiKey) return Response.json({
			success: false,
			error: "ECIG360_API_KEY non configurata"
		});
		try {
			const url = `${baseUrl}/collegamenti-esterni/negozi`;
			const res = await fetch(url, { headers: { Authorization: `Bearer ${apiKey}` } });
			let data;
			if (!res.ok) {
				const text = await res.text();
				return Response.json({
					success: false,
					error: `ECIG360 errore (${res.status}): ${text.slice(0, 200)}`
				});
			}
			try {
				data = await res.json();
			} catch (e) {
				return Response.json({
					success: false,
					error: `ECIG360 risposta non valida: ${String(e).slice(0, 200)}`
				});
			}
			if (!data.data || !Array.isArray(data.data)) return Response.json({
				success: false,
				error: "Formato risposta ECIG360 non valido"
			});
			const negozi = data.data;
			let count = 0;
			for (const n of negozi) {
				const ecigIdNum = typeof n.id_negozio === "number" ? n.id_negozio : Number(n.id_negozio);
				if (!ecigIdNum) continue;
				const slug = (String(n.nome ?? "").toLowerCase() || "negozio").replace(/[^a-z0-9]+/g, "-");
				await prisma.store.upsert({
					where: { slug },
					update: {
						name: String(n.nome ?? ""),
						slug: (String(n.nome ?? "").toLowerCase() || "negozio").replace(/[^a-z0-9]+/g, "-"),
						ecigId: ecigIdNum,
						ecigStoreName: String(n.nome ?? ""),
						phone: String(n.telefono ?? "").trim() || null,
						email: String(n.email ?? "").trim() || null,
						address: String(n.indirizzo ?? "").trim() || null,
						city: String(n.citta ?? "").trim() || null,
						cap: String(n.cap ?? "").trim() || null,
						ecigProvincia: String(n.provincia ?? "").trim() || null,
						ecigPartitaIva: String(n.p_iva ?? "").trim() || null,
						ecigCodiceFiscale: String(n.c_fisc ?? "").trim() || null,
						status: "ACTIVE"
					},
					create: {
						name: String(n.nome ?? ""),
						slug: (String(n.nome ?? "").toLowerCase() || "negozio").replace(/[^a-z0-9]+/g, "-"),
						ecigId: ecigIdNum,
						ecigStoreName: String(n.nome ?? ""),
						phone: String(n.telefono ?? "").trim() || null,
						email: String(n.email ?? "").trim() || null,
						address: String(n.indirizzo ?? "").trim() || null,
						city: String(n.citta ?? "").trim() || null,
						cap: String(n.cap ?? "").trim() || null,
						ecigProvincia: String(n.provincia ?? "").trim() || null,
						ecigPartitaIva: String(n.p_iva ?? "").trim() || null,
						ecigCodiceFiscale: String(n.c_fisc ?? "").trim() || null,
						status: "ACTIVE"
					}
				});
				count++;
			}
			return Response.json({
				success: true,
				count
			}, { status: 200 });
		} catch (err) {
			return Response.json({
				success: false,
				error: String(err)
			}, { status: 500 });
		}
	}
	async function getOrCreateBrandId(name) {
		const trimmed = (name ?? "").trim();
		if (!trimmed) return null;
		let brand = await prisma.brand.findFirst({ where: { name: trimmed } });
		if (brand) return brand.id;
		brand = await prisma.brand.create({ data: {
			name: trimmed,
			slug: trimmed.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "marca"
		} });
		return brand.id;
	}
	if (path === "/api/cart") {
		const auth = getTokenFromCookie(readCookie(ctx.request));
		if (!auth) return Response.json({ error: "Non autenticato" }, { status: 401 });
		const user = await prisma.user.findUnique({
			where: { id: auth.sub },
			select: {
				storeId: true,
				store: { select: { ecigId: true } }
			}
		});
		if (!user) return Response.json({ error: "Utente non trovato" }, { status: 404 });
		const body = await ctx.request.json();
		const items = Array.isArray(body.items) ? body.items : [];
		if (items.length === 0) return Response.json({ error: "Nessun articolo" }, { status: 400 });
		const products = await prisma.product.findMany({
			where: { OR: items.flatMap((i) => [i.ecigReference ? { ecigReference: String(i.ecigReference) } : {}, i.productId !== void 0 && Number.isInteger(Number(i.productId)) ? { id: Number(i.productId) } : {}].filter(Boolean)) },
			include: {
				inventory: true,
				store: true
			}
		});
		const byRef = new Map(products.map((p) => [String(p.ecigReference ?? ""), p]));
		const byId = new Map(products.map((p) => [p.id, p]));
		for (const item of items) {
			const product = byRef.get(String(item.ecigReference ?? "")) || (item.productId !== void 0 ? byId.get(Number(item.productId)) : null);
			if (!product) return Response.json({ error: `Prodotto ${item.ecigReference ?? item.productId} non trovato` }, { status: 404 });
			if (((product.inventory?.find((inv) => inv.ecigId === user.store?.ecigId))?.stock ?? 0) - (Number(item.quantity) || 1) < 0) return Response.json({ error: `Giacenza insufficiente per ${product.name}` }, { status: 409 });
		}
		return Response.json({
			ok: true,
			itemsCount: items.length
		});
	}
	if (path === "/api/products") {
		const { searchParams } = ctx.url;
		const whereId = searchParams.get("where[id]");
		if (whereId) {
			const id = Number(whereId);
			const prod = await prisma.product.findUnique({
				where: { id },
				include: {
					category: true,
					store: true,
					inventory: { include: { store: true } }
				}
			});
			return Response.json({ products: prod ? [prod] : [] });
		}
		return Response.json(await listProducts({
			page: Number(searchParams.get("page") ?? 1),
			limit: Math.min(200, Number(searchParams.get("limit") ?? 100))
		}));
	}
	if (path.startsWith("/api/sync-products/")) {
		const auth = getTokenFromCookie(readCookie(ctx.request));
		if (!auth || !isAdmin(auth.role)) return Response.json({ error: "Admin richiesto" }, { status: 403 });
		const storeId = parseId(path, /^\/api\/sync-products\/(\d+)$/);
		if (!storeId) return Response.json({ error: "Store ID mancante" }, { status: 400 });
		const baseUrl = process.env.ECIG360_BASE_URL ?? "https://api.ecig360.net";
		const apiKey = process.env.ECIG360_API_KEY;
		if (!apiKey) return Response.json({
			success: false,
			error: "ECIG360_API_KEY non configurata"
		});
		try {
			const ecigId = (await prisma.store.findUnique({
				where: { id: storeId },
				select: { ecigId: true }
			}))?.ecigId ?? 0;
			if (!ecigId) return Response.json({
				success: false,
				error: `Store ${storeId} non integrato ECIG360 (ecigId 0)`
			}, { status: 400 });
			const url = `${baseUrl}/collegamenti-esterni/snella/${ecigId}`;
			const data = await (await fetch(url, { headers: { Authorization: `Bearer ${apiKey}` } })).json();
			if (!data.articoli || !Array.isArray(data.articoli)) return Response.json({
				success: false,
				error: "Formato risposta ECIG360 non valido"
			});
			const articoli = data.articoli;
			let count = 0;
			const stores = await prisma.store.findMany();
			for (const a of articoli) {
				const ecigRef = String(a.reference ?? "").trim();
				if (!ecigRef) continue;
				const price = typeof a.price === "number" ? a.price : parseFloat(String(a.price)) ?? 0;
				const stock = typeof a.giacenza === "number" ? a.giacenza : 0;
				const product = await prisma.product.upsert({
					where: { ecigReference: ecigRef },
					update: {
						name: a.name ?? "",
						price,
						brandId: await getOrCreateBrandId(String(a.marca ?? "")),
						ecigCategoria: String(a.categoria ?? ""),
						ecigFornitore: String(a.fornitore ?? ""),
						ean: a.eans?.[0] ?? "",
						ecigImageUrl: String(a.img_url ?? "")
					},
					create: {
						ecigReference: ecigRef,
						name: a.name ?? "",
						price,
						brandId: await getOrCreateBrandId(String(a.marca ?? "")),
						ecigCategoria: String(a.categoria ?? ""),
						ecigFornitore: String(a.fornitore ?? ""),
						ean: a.eans?.[0] ?? "",
						ecigImageUrl: String(a.img_url ?? "")
					}
				});
				for (const s of stores) {
					const ecigId = s.ecigId ?? 0;
					if (await prisma.storeInventory.findFirst({ where: {
						productId: product.id,
						ecigId
					} })) await prisma.storeInventory.update({
						where: { productId_ecigId: {
							productId: product.id,
							ecigId
						} },
						data: { stock }
					});
					else await prisma.storeInventory.create({ data: {
						productId: product.id,
						ecigId,
						stock
					} });
				}
				count++;
			}
			return Response.json({
				success: true,
				count
			}, { status: 200 });
		} catch (err) {
			return Response.json({
				success: false,
				error: String(err)
			}, { status: 500 });
		}
	}
	if (path.startsWith("/api/sync-stock/")) {
		const auth = getTokenFromCookie(readCookie(ctx.request));
		if (!auth || !isAdmin(auth.role)) return Response.json({ error: "Admin richiesto" }, { status: 403 });
		const storeId = parseId(path, /^\/api\/sync-stock\/(\d+)$/);
		if (!storeId) return Response.json({ error: "Store ID mancante" }, { status: 400 });
		const baseUrl = process.env.ECIG360_BASE_URL ?? "https://api.ecig360.net";
		const apiKey = process.env.ECIG360_API_KEY;
		if (!apiKey) return Response.json({
			success: false,
			error: "ECIG360_API_KEY non configurata"
		});
		try {
			const ecigId = (await prisma.store.findUnique({
				where: { id: storeId },
				select: { ecigId: true }
			}))?.ecigId ?? 0;
			if (!ecigId) return Response.json({
				success: false,
				error: `Store ${storeId} non integrato ECIG360 (ecigId 0)`
			}, { status: 400 });
			const url = `${baseUrl}/collegamenti-esterni/giacenze/${ecigId}`;
			const data = await (await fetch(url, { headers: { Authorization: `Bearer ${apiKey}` } })).json();
			if (!data.articoli || !Array.isArray(data.articoli)) return Response.json({
				success: false,
				error: "Formato risposta ECIG360 non valido"
			});
			const articoli = data.articoli;
			let count = 0;
			const stores = await prisma.store.findMany();
			for (const a of articoli) {
				const ecigRef = String(a.reference ?? "").trim();
				if (!ecigRef) continue;
				const stock = typeof a.giacenza === "number" ? a.giacenza : 0;
				const product = await prisma.product.findFirst({ where: { ecigReference: ecigRef } });
				if (!product) continue;
				for (const s of stores) {
					const ecigId = s.ecigId ?? 0;
					if (await prisma.storeInventory.findFirst({ where: {
						productId: product.id,
						ecigId
					} })) await prisma.storeInventory.update({
						where: { productId_ecigId: {
							productId: product.id,
							ecigId
						} },
						data: { stock }
					});
					else await prisma.storeInventory.create({ data: {
						productId: product.id,
						ecigId,
						stock
					} });
				}
				count++;
			}
			return Response.json({
				success: true,
				count
			}, { status: 200 });
		} catch (err) {
			return Response.json({
				success: false,
				error: String(err)
			}, { status: 500 });
		}
	}
	const auth = getTokenFromCookie(readCookie(ctx.request));
	if (!auth || !isAdmin(auth.role)) return Response.json({ error: "Admin richiesto" }, { status: 403 });
	const body = await ctx.request.json();
	return Response.json(await createProduct(body), { status: 201 });
};
var PUT = async (ctx) => {
	const auth = getTokenFromCookie(readCookie(ctx.request));
	if (!auth) return Response.json({ error: "Non autenticato" }, { status: 401 });
	const path = ctx.url.pathname;
	if (path === "/api/profilo") {
		const body = await ctx.request.json();
		return Response.json(await updateProfile(auth.sub, body.nome ?? null, body.cognome ?? null, body.telefono ?? null, body.email ?? null));
	}
	if (path === "/api/profilo/password") {
		const body = await ctx.request.json();
		if (!body.currentPw || !body.newPw) return Response.json({ error: "Password richiesta" }, { status: 400 });
		const bcrypt = await import("bcryptjs");
		if (!await bcrypt.compare(body.currentPw, (await prisma.user.findUnique({ where: { id: auth.sub } }))?.passwordHash ?? "")) return Response.json({ error: "Password corrente non valida" }, { status: 401 });
		if (body.newPw !== body.confirm) return Response.json({ error: "Le password non corrispondono" }, { status: 400 });
		const hash = await bcrypt.hash(body.newPw, 10);
		return Response.json(await prisma.user.update({
			where: { id: auth.sub },
			data: { passwordHash: hash }
		}), { status: 201 });
	}
	if (auth.role && !isAdmin(auth.role)) return Response.json({ error: "Admin richiesto" }, { status: 403 });
	if (path.startsWith("/api/stores/")) {
		if (auth.role !== "SUPERADMIN") return Response.json({ error: "Solo super admin" }, { status: 403 });
		const id = parseId(path, /^\/api\/stores\/(\d+)$/);
		if (!id) return Response.json({ error: "Path non valido" }, { status: 400 });
		const body = await ctx.request.json();
		return Response.json(await updateStore(id, body));
	}
	if (path.startsWith("/api/customers/")) {
		if (auth.role !== "SUPERADMIN") return Response.json({ error: "Solo super admin" }, { status: 403 });
		const id = parseId(path, /^\/api\/customers\/(\d+)$/);
		if (!id) return Response.json({ error: "Path non valido" }, { status: 400 });
		const body = await ctx.request.json();
		return Response.json(await updateCustomer(id, body));
	}
	if (path.startsWith("/api/users/")) {
		if (auth.role !== "SUPERADMIN") return Response.json({ error: "Solo super admin" }, { status: 403 });
		const id = parseId(path, /^\/api\/users\/(\d+)$/);
		if (!id) return Response.json({ error: "Path non valido" }, { status: 400 });
		const body = await ctx.request.json();
		return Response.json(await updateAdmin(id, body));
	}
	if (path.startsWith("/api/content/")) {
		const id = parseId(path, /^\/api\/content\/(\d+)$/);
		if (!id) return Response.json({ error: "Path non valido" }, { status: 400 });
		const body = await ctx.request.json();
		return Response.json(await updateContent(id, body));
	}
	const id = parseId(path, /^\/api\/products\/(\d+)$/);
	if (!id) return Response.json({ error: "Path non valido" }, { status: 400 });
	const body = await ctx.request.json();
	return Response.json(await updateProduct(id, body));
};
var DELETE = async (ctx) => {
	const auth = getTokenFromCookie(readCookie(ctx.request));
	if (!auth || !isAdmin(auth.role)) return Response.json({ error: "Admin richiesto" }, { status: 403 });
	const path = ctx.url.pathname;
	if (path.startsWith("/api/stores/")) {
		if (auth.role !== "SUPERADMIN") return Response.json({ error: "Solo super admin" }, { status: 403 });
		const id = parseId(path, /^\/api\/stores\/(\d+)$/);
		if (!id) return Response.json({ error: "Path non valido" }, { status: 400 });
		const store = await prisma.store.findUnique({ where: { id } });
		if (!store) return Response.json({ error: "Store non trovato" }, { status: 404 });
		if (store.ecigId != null) {
			await prisma.storeInventory.deleteMany({ where: { ecigId: store.ecigId } });
			await prisma.product.updateMany({
				where: { storeId: store.ecigId },
				data: { storeId: null }
			});
		}
		await prisma.user.updateMany({
			where: { storeId: store.id },
			data: { storeId: null }
		});
		await prisma.storeHours.deleteMany({ where: { storeId: store.id } });
		await prisma.storeClosingDate.deleteMany({ where: { storeId: store.id } });
		await prisma.syncLog.deleteMany({ where: { storeId: store.id } });
		await prisma.store.delete({ where: { id: store.id } });
		return Response.json({ ok: true });
	}
	if (path.startsWith("/api/customers/")) {
		if (auth.role !== "SUPERADMIN") return Response.json({ error: "Solo super admin" }, { status: 403 });
		const id = parseId(path, /^\/api\/customers\/(\d+)$/);
		if (!id) return Response.json({ error: "Path non valido" }, { status: 400 });
		await deleteCustomer(id);
		return Response.json({ ok: true });
	}
	if (path.startsWith("/api/users/")) {
		if (auth.role !== "SUPERADMIN") return Response.json({ error: "Solo super admin" }, { status: 403 });
		const id = parseId(path, /^\/api\/users\/(\d+)$/);
		if (!id) return Response.json({ error: "Path non valido" }, { status: 400 });
		await deleteAdmin(id);
		return Response.json({ ok: true });
	}
	if (path.startsWith("/api/content/")) {
		const id = parseId(path, /^\/api\/content\/(\d+)$/);
		if (!id) return Response.json({ error: "Path non valido" }, { status: 400 });
		await deleteContent(id);
		return Response.json({ ok: true });
	}
	const id = parseId(path, /^\/api\/products\/(\d+)$/);
	if (!id) return Response.json({ error: "Path non valido" }, { status: 400 });
	await deleteProduct(id);
	return Response.json({ ok: true });
};
// src/pages/api/[...rest].ts
var ____rest__exports = /* @__PURE__ */ __exportAll({
	DELETE: () => DELETE,
	GET: () => GET,
	POST: () => POST,
	PUT: () => PUT
});
// \0virtual:astro:page:src/pages/api/[...rest]@_@ts
var page = () => ____rest__exports;
export { page };
