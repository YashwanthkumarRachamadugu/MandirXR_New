import crypto from "crypto";
import { query } from "./db.js";

// Signing secret. Set AUTH_SECRET in .env so tokens survive server restarts.
// Without it, a random secret is generated and all existing tokens are invalidated on restart.
const SECRET = process.env.AUTH_SECRET || crypto.randomBytes(32).toString("hex");
const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

const b64url = (buf) =>
  Buffer.from(buf).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

const sign = (payloadB64) =>
  b64url(crypto.createHmac("sha256", SECRET).update(payloadB64).digest());

export const issueToken = (uid) => {
  const payload = b64url(JSON.stringify({ uid, exp: Date.now() + TOKEN_TTL_MS }));
  return `${payload}.${sign(payload)}`;
};

const verifyToken = (token) => {
  if (typeof token !== "string") return null;
  const [payload, sig, extra] = token.split(".");
  if (extra !== undefined) return null;
  if (!payload || !sig) return null;
  const expected = sign(payload);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64").toString("utf8"));
    if (typeof data.uid !== "string" || !Number.isFinite(data.exp) || data.exp <= Date.now()) return null;
    return data;
  } catch {
    return null;
  }
};

// Loads the caller from the database (so role changes apply immediately) and attaches req.user.
export const requireAuth = async (req, res, next) => {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    const data = verifyToken(token);
    if (!data) return res.status(401).json({ error: "Not signed in" });

    const rows = await query("SELECT uid, role FROM users WHERE uid = ?", [data.uid]);
    if (rows.length === 0) return res.status(401).json({ error: "Not signed in" });

    req.user = { uid: rows[0].uid, role: rows[0].role };
    next();
  } catch (err) {
    console.error("Auth Error:", err);
    res.status(500).json({ error: "Authentication failed" });
  }
};

export const requireAdmin = (req, res, next) =>
  requireAuth(req, res, () => {
    if (req.user.role !== "admin") {
      return res.status(403).json({ error: "Admin access required" });
    }
    next();
  });

// Allows the account owner or an admin.
export const requireSelfOrAdmin = (getUid) => (req, res, next) =>
  requireAuth(req, res, () => {
    if (req.user.role === "admin" || req.user.uid === getUid(req)) return next();
    res.status(403).json({ error: "Not allowed" });
  });

export const optionalAuth = (req, res, next) => {
  if (req.headers.authorization) return requireAuth(req, res, next);
  next();
};
