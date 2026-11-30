import "./db_BnmVzzAw.mjs";
import "bcryptjs";
import jwt from "jsonwebtoken";
// src/server/auth.ts
function verifyToken(token) {
	try {
		return jwt.verify(token, process.env.JWT_SECRET);
	} catch {
		return null;
	}
}
function getTokenFromCookie(cookieHeader) {
	if (!cookieHeader) return null;
	const match = cookieHeader.match(/(?:^|;\s*)token=([^;]+)/);
	if (!match) return null;
	return verifyToken(match[1]);
}
function isAdmin(role) {
	return role === "ADMIN" || role === "SUPERADMIN";
}
function isSuperAdmin(role) {
	return role === "SUPERADMIN";
}
export { isAdmin as n, isSuperAdmin as r, getTokenFromCookie as t };
