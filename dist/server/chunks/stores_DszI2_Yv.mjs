import { i as prisma } from "./db_BnmVzzAw.mjs";
import "@prisma/client";
import bcrypt from "bcryptjs";
// src/server/api/stores.ts
function scopeFor(auth) {
	return auth.role === "SUPERADMIN" ? { all: true } : {
		all: false,
		storeId: auth.storeId ?? null
	};
}
function productWhere(auth) {
	const s = scopeFor(auth);
	return s.all ? {} : { storeId: s.storeId ?? -1 };
}
function customerWhere(auth) {
	const s = scopeFor(auth);
	return s.all ? {} : { storeId: s.storeId ?? -1 };
}
function slugify(name) {
	return name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
async function listStores() {
	return prisma.store.findMany({
		orderBy: { name: "asc" },
		include: { _count: { select: {
			products: true,
			users: true
		} } }
	});
}
async function createStore(input) {
	const name = input.name.trim();
	const slug = slugify(name);
	const rows = await prisma.$queryRaw`SELECT COALESCE(MAX(\`ecigId\`), 0) AS \`maxId\` FROM \`Store\``;
	return prisma.store.create({ data: {
		name,
		slug,
		city: input.city?.trim() || null,
		phone: input.phone?.trim() || null,
		email: input.email?.trim() || null,
		address: input.address?.trim() || null,
		cap: input.cap?.trim() || null,
		ecigId: (Number(rows[0].maxId) ?? 0) + 1,
		ecigProvincia: input.ecigProvincia?.trim() || null,
		ecigPartitaIva: input.ecigPartitaIva?.trim() || null,
		ecigCodiceFiscale: input.ecicCodiceFiscode?.trim() || null
	} });
}
async function updateStore(id, input) {
	const name = input.name.trim();
	return prisma.store.update({
		where: { id },
		data: {
			name,
			slug: slugify(name),
			city: input.city?.trim() || null,
			phone: input.phone?.trim() || null,
			email: input.email?.trim() || null,
			address: input.address?.trim() || null,
			cap: input.cap?.trim() || null,
			ecigProvincia: input.ecigProvincia?.trim() || null,
			ecigPartitaIva: input.ecigPartitaIva?.trim() || null,
			ecigCodiceFiscale: input.ecigCodiceFiscale?.trim() || null
		}
	});
}
async function listCustomers(auth) {
	return prisma.user.findMany({
		where: {
			role: "USER",
			...customerWhere(auth)
		},
		orderBy: { createdAt: "desc" },
		include: { store: true }
	});
}
async function createCustomer(input) {
	const hash = await bcrypt.hash(input.password, 10);
	return prisma.user.create({ data: {
		email: input.email.trim(),
		passwordHash: hash,
		role: "USER",
		storeId: input.storeId,
		nome: input.nome?.trim() || null,
		cognome: input.cognome?.trim() || null,
		telefono: input.telefono?.trim() || null,
		fidelityCard: input.fidelityCard?.trim() || null,
		status: input.status ?? "PENDING"
	} });
}
async function updateCustomer(id, input) {
	return prisma.user.update({
		where: { id },
		data: {
			email: input.email?.trim(),
			storeId: input.storeId,
			nome: input.nome?.trim() || null,
			cognome: input.cognome?.trim() || null,
			telefono: input.telefono?.trim() || null,
			fidelityCard: input.fidelityCard?.trim() || null,
			status: input.status
		}
	});
}
async function deleteCustomer(id) {
	return prisma.user.delete({ where: { id } });
}
function userWhere(auth) {
	const s = scopeFor(auth);
	return s.all ? {} : { storeId: s.storeId ?? -1 };
}
async function listUsers(auth) {
	return prisma.user.findMany({
		where: {
			role: { in: ["ADMIN", "SUPERADMIN"] },
			...userWhere(auth)
		},
		orderBy: { id: "asc" },
		include: { store: true }
	});
}
async function createUser(input) {
	if (await prisma.user.findUnique({ where: { email: input.email.trim() } })) throw new Error("Email già registrata");
	const hash = await bcrypt.hash(input.password, 10);
	return prisma.user.create({ data: {
		email: input.email.trim(),
		passwordHash: hash,
		role: input.role,
		storeId: input.storeId
	} });
}
async function updateAdmin(id, input) {
	return prisma.user.update({
		where: { id },
		data: {
			email: input.email?.trim(),
			role: input.role,
			storeId: input.storeId
		}
	});
}
async function deleteAdmin(id) {
	return prisma.user.delete({ where: { id } });
}
export { deleteAdmin as a, listStores as c, updateAdmin as d, updateCustomer as f, customerWhere as i, listUsers as l, createStore as n, deleteCustomer as o, updateStore as p, createUser as r, listCustomers as s, createCustomer as t, productWhere as u };
