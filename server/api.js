import { createReadCache, concurrencyLimit } from "./loadControl.js";
import express from "express";
import bcrypt from "bcryptjs";
import fs from "fs";
import path from "path";
import { query, pool } from "./db.js";
import Groq from "groq-sdk";
import { issueToken, optionalAuth, requireAuth, requireAdmin, requireSelfOrAdmin } from "./auth.js";

const router = express.Router();
const catalogCache = createReadCache();
router.use((req, res, next) => {
  if (["POST", "PUT", "DELETE"].includes(req.method) && /^\/(temples|models)(\/|$)/.test(req.path)) {
    res.once("finish", () => { if (res.statusCode < 400) catalogCache.clear(); });
  }
  next();
});
router.use(["/auth/login", "/auth/register"], concurrencyLimit(4));
router.use("/chat", concurrencyLimit(4));

// Reuse one Groq client across requests instead of constructing one per /chat call
let groqClient = null;
const getGroq = (apiKey) => {
  if (!groqClient) groqClient = new Groq({ apiKey, timeout: 15000, maxRetries: 0 });
  return groqClient;
};

// Helper to generate IDs
const generateId = (prefix = "id") =>
  `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

// ==========================================
// 1. SYSTEM & HEALTH
// ==========================================
router.get("/health", async (req, res) => {
  try {
    const result = await query("SELECT 1 + 1 AS connected");
    res.json({
      status: "ok",
      database: "connected (XAMPP MySQL)",
      port: process.env.DB_PORT || 3307,
      result: result[0],
    });
  } catch (err) {
    res.status(500).json({ status: "error", error: err.message });
  }
});

// ==========================================
// 2. AUTHENTICATION & USERS
// ==========================================
router.post("/auth/register", async (req, res) => {
  try {
    const { email, password, displayName } = req.body;
    if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password || email.length > 254 || password.length > 72) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const cleanEmail = email.trim().toLowerCase();
    const existing = await query("SELECT * FROM users WHERE email = ?", [cleanEmail]);
    if (existing.length > 0) {
      return res.status(400).json({ error: "An account already exists with this email." });
    }

    const uid = generateId("usr");
    const hashedPassword = await bcrypt.hash(password, 10);
    const now = Date.now();
    const name = typeof displayName === "string" ? displayName.trim().slice(0, 255) || "Heritage Devotee" : "Heritage Devotee";

    await query(
      `INSERT INTO users (uid, email, password, displayName, photoURL, points, role, approvalStatus, exploredStates, achievements, createdAt, lastLoginAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        uid,
        cleanEmail,
        hashedPassword,
        name,
        `https://api.dicebear.com/7.x/bottts/svg?seed=${uid}`,
        150, // Starting bonus points
        "user",
        "none",
        JSON.stringify(["Uttar Pradesh", "Tamil Nadu"]),
        JSON.stringify(["Welcome Pilgrim"]),
        now,
        now,
        now,
      ]
    );

    const user = {
      uid,
      email: cleanEmail,
      displayName: name,
      photoURL: `https://api.dicebear.com/7.x/bottts/svg?seed=${uid}`,
      token: issueToken(uid),
    };

    const profile = {
      uid,
      displayName: name,
      email: cleanEmail,
      photoURL: user.photoURL,
      providers: ["password"],
      points: 150,
      exploredStates: ["Uttar Pradesh", "Tamil Nadu"],
      achievements: ["Welcome Pilgrim"],
      role: "user",
      approvalStatus: "none",
      tasks: [],
      createdAt: now,
      lastLoginAt: now,
      updatedAt: now,
    };

    res.json({ user, profile });
  } catch (error) {
    console.error("Register Error:", error);
    res.status(500).json({ error: "Failed to register user" });
  }
});

router.post("/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password || email.length > 254 || password.length > 72) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const cleanEmail = email.trim().toLowerCase();
    const users = await query("SELECT * FROM users WHERE email = ?", [cleanEmail]);

    if (users.length === 0) {
      return res.status(401).json({ error: "No account found with that email." });
    }

    const dbUser = users[0];
    const isHashed = /^\$2[aby]\$/.test(dbUser.password || "");
    let passwordMatch = false;

    if (isHashed) {
      passwordMatch = await bcrypt.compare(password, dbUser.password);
    } else {
      // Legacy plaintext row (e.g. seed data): compare once, then migrate to a bcrypt hash
      passwordMatch = password === dbUser.password;
      if (passwordMatch) {
        const newHash = await bcrypt.hash(password, 10);
        await query("UPDATE users SET password = ? WHERE uid = ?", [newHash, dbUser.uid]);
      }
    }

    if (!passwordMatch) {
      return res.status(401).json({ error: "Incorrect email or password." });
    }

    const now = Date.now();
    await query("UPDATE users SET lastLoginAt = ?, updatedAt = ? WHERE uid = ?", [
      now,
      now,
      dbUser.uid,
    ]);

    const tasks = await query("SELECT * FROM tasks WHERE userId = ?", [dbUser.uid]);

    const user = {
      uid: dbUser.uid,
      email: dbUser.email,
      displayName: dbUser.displayName,
      photoURL: dbUser.photoURL,
      token: issueToken(dbUser.uid),
    };

    const profile = {
      uid: dbUser.uid,
      displayName: dbUser.displayName,
      email: dbUser.email,
      photoURL: dbUser.photoURL,
      providers: ["password"],
      points: dbUser.points || 0,
      exploredStates: dbUser.exploredStates ? JSON.parse(dbUser.exploredStates) : [],
      achievements: dbUser.achievements ? JSON.parse(dbUser.achievements) : [],
      role: dbUser.role || "user",
      approvalStatus: dbUser.approvalStatus || "none",
      tasks: tasks.map((t) => ({
        id: t.taskId,
        title: t.title,
        description: t.description,
        assignedAt: Number(t.assignedAt),
      })),
      createdAt: Number(dbUser.createdAt),
      lastLoginAt: now,
      updatedAt: now,
    };

    res.json({ user, profile });
  } catch (error) {
    console.error("Login Error:", error);
    res.status(500).json({ error: "Failed to log in" });
  }
});

router.get("/auth/profile/:uid", requireSelfOrAdmin((req) => req.params.uid), async (req, res) => {
  try {
    const { uid } = req.params;
    const users = await query("SELECT * FROM users WHERE uid = ?", [uid]);

    if (users.length === 0) {
      return res.status(404).json({ error: "User profile not found" });
    }

    const dbUser = users[0];
    const tasks = await query("SELECT * FROM tasks WHERE userId = ?", [uid]);

    const profile = {
      uid: dbUser.uid,
      displayName: dbUser.displayName,
      email: dbUser.email,
      photoURL: dbUser.photoURL,
      providers: ["password"],
      points: dbUser.points || 0,
      exploredStates: dbUser.exploredStates ? JSON.parse(dbUser.exploredStates) : [],
      achievements: dbUser.achievements ? JSON.parse(dbUser.achievements) : [],
      role: dbUser.role || "user",
      approvalStatus: dbUser.approvalStatus || "none",
      tasks: tasks.map((t) => ({
        id: t.taskId,
        title: t.title,
        description: t.description,
        assignedAt: Number(t.assignedAt),
      })),
      createdAt: Number(dbUser.createdAt),
      lastLoginAt: Number(dbUser.lastLoginAt),
      updatedAt: Number(dbUser.updatedAt),
    };

    res.json(profile);
  } catch (error) {
    console.error("Profile Fetch Error:", error);
    res.status(500).json({ error: "Failed to fetch profile" });
  }
});

router.put("/auth/profile/:uid", requireSelfOrAdmin((req) => req.params.uid), async (req, res) => {
  try {
    const { uid } = req.params;
    const { displayName, photoURL, points, exploredStates, achievements } = req.body;
    // Users may not change their own role, approval status, or points.
    const isAdmin = req.user.role === "admin";
    const role = isAdmin ? req.body.role : undefined;
    const approvalStatus = isAdmin ? req.body.approvalStatus : undefined;
    const now = Date.now();

    await query(
      `UPDATE users SET 
        displayName = COALESCE(?, displayName),
        photoURL = COALESCE(?, photoURL),
        points = COALESCE(?, points),
        exploredStates = COALESCE(?, exploredStates),
        achievements = COALESCE(?, achievements),
        role = COALESCE(?, role),
        approvalStatus = COALESCE(?, approvalStatus),
        updatedAt = ?
      WHERE uid = ?`,
      [
        displayName || null,
        photoURL || null,
        isAdmin && Number.isFinite(points) ? points : null,
        exploredStates ? JSON.stringify(exploredStates) : null,
        achievements ? JSON.stringify(achievements) : null,
        role || null,
        approvalStatus || null,
        now,
        uid,
      ]
    );

    res.json({ success: true, message: "Profile updated" });
  } catch (error) {
    console.error("Profile Update Error:", error);
    res.status(500).json({ error: "Failed to update profile" });
  }
});

router.post("/auth/points", requireAuth, async (req, res) => {
  try {
    const { uid, delta } = req.body;
    if (!uid) return res.status(400).json({ error: "UID required" });
    if (req.user.uid !== uid && req.user.role !== "admin") {
      return res.status(403).json({ error: "Not allowed" });
    }

    // Non-admins can only earn small amounts per request, so points cannot be inflated
    const raw = Number(delta) || 0;
    const change = req.user.role === "admin" ? raw : Math.min(Math.max(raw, 0), 50);
    const now = Date.now();
    await query("UPDATE users SET points = points + ?, updatedAt = ? WHERE uid = ?", [
      change,
      now,
      uid,
    ]);

    const updated = await query("SELECT points FROM users WHERE uid = ?", [uid]);
    res.json({ success: true, points: updated[0]?.points || 0 });
  } catch (error) {
    console.error("Points Error:", error);
    res.status(500).json({ error: "Failed to update points" });
  }
});

// ==========================================
// 3. ROLES & VOLUNTEERING
// ==========================================
router.post("/roles/request", requireSelfOrAdmin((req) => req.body.uid), async (req, res) => {
  try {
    const { uid, role, message } = req.body;
    if (!uid || !role) return res.status(400).json({ error: "Missing required fields" });
    if (!["volunteer", "tourist", "user"].includes(role)) {
      return res.status(400).json({ error: "Invalid role" });
    }

    const now = Date.now();
    await query(
      "UPDATE users SET role = ?, approvalStatus = 'pending', updatedAt = ? WHERE uid = ?",
      [role, now, uid]
    );

    await query(
      "INSERT INTO volunteer_requests (userId, role, message, status, createdAt) VALUES (?, ?, ?, 'pending', ?)",
      [uid, role, message || "", now]
    );

    res.json({ success: true, message: "Request sent successfully! Awaiting Admin approval." });
  } catch (error) {
    console.error("Role Request Error:", error);
    res.status(500).json({ error: "Failed to submit request" });
  }
});

router.get("/roles/requests", requireAdmin, async (req, res) => {
  try {
    const requests = await query(
      `SELECT vr.*, u.displayName, u.email, u.photoURL 
       FROM volunteer_requests vr 
       LEFT JOIN users u ON vr.userId = u.uid 
       ORDER BY vr.createdAt DESC`
    );
    res.json(requests);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch volunteer requests" });
  }
});

router.get("/volunteers", requireAdmin, async (req, res) => {
  try {
    const requests = await query(
      `SELECT vr.*, u.displayName, u.email, u.photoURL 
       FROM volunteer_requests vr 
       LEFT JOIN users u ON vr.userId = u.uid 
       ORDER BY vr.createdAt DESC`
    );
    res.json(requests);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch volunteer requests" });
  }
});

router.put("/roles/status", requireAdmin, async (req, res) => {
  try {
    const { targetUid, status } = req.body;
    const now = Date.now();
    await query("UPDATE users SET approvalStatus = ?, updatedAt = ? WHERE uid = ?", [
      status,
      now,
      targetUid,
    ]);
    res.json({ success: true, status });
  } catch (error) {
    res.status(500).json({ error: "Failed to update status" });
  }
});

router.put("/roles/requests/:id", requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { status, role } = req.body;
    const now = Date.now();

    const rows = await query("SELECT * FROM volunteer_requests WHERE id = ?", [id]);
    if (rows.length === 0) return res.status(404).json({ error: "Request not found" });

    const request = rows[0];
    await query("UPDATE volunteer_requests SET status = ? WHERE id = ?", [status, id]);

    if (status === "approved") {
      const targetRole = role || request.role || "volunteer";
      await query(
        "UPDATE users SET role = ?, approvalStatus = 'approved', updatedAt = ? WHERE uid = ?",
        [targetRole, now, request.userId]
      );
    } else if (status === "rejected") {
      await query(
        "UPDATE users SET approvalStatus = 'rejected', updatedAt = ? WHERE uid = ?",
        [now, request.userId]
      );
    }

    res.json({ success: true, message: `Request ${status} successfully` });
  } catch (error) {
    console.error("Update Request Error:", error);
    res.status(500).json({ error: "Failed to update role request" });
  }
});

router.post("/tasks/assign", requireAdmin, async (req, res) => {
  try {
    const { targetUid, title, description } = req.body;
    if (!targetUid || !title) {
      return res.status(400).json({ error: "Target user and task title are required" });
    }
    const taskId = generateId("task");
    const now = Date.now();

    await query(
      "INSERT INTO tasks (taskId, userId, title, description, assignedAt) VALUES (?, ?, ?, ?, ?)",
      [taskId, targetUid, title, description || "", now]
    );

    await query("UPDATE users SET updatedAt = ? WHERE uid = ?", [now, targetUid]);

    res.json({ success: true, taskId, message: "Task assigned successfully!" });
  } catch (error) {
    console.error("Assign Task Error:", error);
    res.status(500).json({ error: "Failed to assign task" });
  }
});

// ==========================================
// 4. BLOGS & COMMUNITY
// ==========================================
router.get("/blogs", optionalAuth, async (req, res) => {
  try {
    const uid = req.user?.uid;
    const blogs = await query("SELECT * FROM blogs WHERE isPublic = 1 OR authorId = ? ORDER BY createdAt DESC", [uid || ""]);

    // Fetch liked posts by user if uid provided
    let likedBlogIds = new Set();
    if (uid) {
      const userLikes = await query("SELECT blogId FROM blog_likes WHERE userId = ?", [uid]);
      likedBlogIds = new Set(userLikes.map((l) => l.blogId));
    }

    const formatted = blogs.map((b) => ({
      id: b.blogId,
      title: b.title,
      author: b.author,
      authorId: b.authorId,
      excerpt: b.excerpt,
      isPublic: Boolean(b.isPublic),
      likes: b.likes || 0,
      comments: b.comments || 0,
      likedBy: likedBlogIds.has(b.blogId) ? [uid] : [],
      date: { seconds: Math.floor(Number(b.createdAt) / 1000) },
    }));

    res.json(formatted);
  } catch (error) {
    console.error("Blogs Fetch Error:", error);
    res.status(500).json({ error: "Failed to fetch blogs" });
  }
});

router.post("/blogs", requireAuth, async (req, res) => {
  try {
    const { title, author, excerpt, isPublic = true } = req.body;
    const authorId = req.user.uid;
    const blogId = generateId("blog");
    const now = Date.now();

    await query(
      `INSERT INTO blogs (blogId, title, author, authorId, excerpt, isPublic, likes, comments, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, 0, 0, ?, ?)`,
      [blogId, title, author, authorId, excerpt, isPublic ? 1 : 0, now, now]
    );

    res.json({ id: blogId, title, author, authorId, excerpt, isPublic });
  } catch (error) {
    console.error("Create Blog Error:", error);
    res.status(500).json({ error: "Failed to create blog" });
  }
});


const requireBlogOwner = async (req, res, next) => {
  const rows = await query("SELECT authorId FROM blogs WHERE blogId = ?", [req.params.id]);
  if (!rows.length) return res.status(404).json({ error: "Blog not found" });
  if (req.user.role !== "admin" && rows[0].authorId !== req.user.uid) return res.status(403).json({ error: "Not allowed" });
  next();
};

router.put("/blogs/:id/visibility", requireAuth, requireBlogOwner, async (req, res) => {
  try {
    const { id } = req.params;
    const { newState } = req.body;
    await query("UPDATE blogs SET isPublic = ? WHERE blogId = ?", [newState ? 1 : 0, id]);
    res.json({ success: true, isPublic: newState });
  } catch (error) {
    res.status(500).json({ error: "Failed to update visibility" });
  }
});

router.put("/blogs/:id", requireAuth, requireBlogOwner, async (req, res) => {
  try {
    const { id } = req.params;
    const { title, excerpt, isPublic } = req.body;
    const now = Date.now();
    await query(
      "UPDATE blogs SET title = COALESCE(?, title), excerpt = COALESCE(?, excerpt), isPublic = COALESCE(?, isPublic), updatedAt = ? WHERE blogId = ?",
      [title || null, excerpt || null, isPublic !== undefined ? (isPublic ? 1 : 0) : null, now, id]
    );
    res.json({ success: true, message: "Blog updated successfully" });
  } catch (error) {
    res.status(500).json({ error: "Failed to update blog" });
  }
});

router.post("/blogs/:id/like", async (req, res) => {
  try {
    const { id } = req.params;
    const { uid } = req.body;
    if (!uid) return res.status(400).json({ error: "UID required" });

    const existing = await query(
      "SELECT * FROM blog_likes WHERE blogId = ? AND userId = ?",
      [id, uid]
    );

    let isLiked = false;
    if (existing.length > 0) {
      await query("DELETE FROM blog_likes WHERE blogId = ? AND userId = ?", [id, uid]);
      await query("UPDATE blogs SET likes = GREATEST(likes - 1, 0) WHERE blogId = ?", [id]);
      isLiked = false;
    } else {
      await query("INSERT INTO blog_likes (blogId, userId) VALUES (?, ?)", [id, uid]);
      await query("UPDATE blogs SET likes = likes + 1 WHERE blogId = ?", [id]);
      isLiked = true;
    }

    const updated = await query("SELECT likes FROM blogs WHERE blogId = ?", [id]);
    res.json({ isLiked, likes: updated[0]?.likes || 0 });
  } catch (error) {
    console.error("Like Error:", error);
    res.status(500).json({ error: "Failed to toggle like" });
  }
});

router.get("/blogs/:id/comments", async (req, res) => {
  try {
    const { id } = req.params;
    const comments = await query(
      "SELECT * FROM blog_comments WHERE blogId = ? ORDER BY createdAt ASC",
      [id]
    );

    const formatted = comments.map((c) => ({
      id: c.commentId,
      author: c.author,
      authorId: c.authorId,
      text: c.text,
      date: { seconds: Math.floor(Number(c.createdAt) / 1000) },
    }));

    res.json(formatted);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch comments" });
  }
});

router.post("/blogs/:id/comments", async (req, res) => {
  try {
    const { id } = req.params;
    const { author, authorId, text } = req.body;
    const commentId = generateId("cmt");
    const now = Date.now();

    await query(
      "INSERT INTO blog_comments (commentId, blogId, author, authorId, text, createdAt) VALUES (?, ?, ?, ?, ?, ?)",
      [commentId, id, author, authorId, text, now]
    );

    await query("UPDATE blogs SET comments = comments + 1 WHERE blogId = ?", [id]);

    res.json({
      id: commentId,
      author,
      authorId,
      text,
      date: { seconds: Math.floor(now / 1000) },
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to add comment" });
  }
});

// ==========================================
// 5. CART & ORDERS (ECOMMERCE)
// ==========================================
router.get("/cart/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    const items = await query(
      "SELECT * FROM cart WHERE userId = ? ORDER BY addedAt DESC",
      [userId]
    );
    res.json(
      items.map((i) => ({
        cartItemId: i.cartItemId,
        id: i.productId,
        name: i.name,
        price: Number(i.price),
        category: i.category,
        state: i.state,
        description: i.description,
        image: i.image,
        quantity: i.quantity,
        userId: i.userId,
      }))
    );
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch cart" });
  }
});

router.post("/cart", async (req, res) => {
  try {
    const { userId, id, name, price, category, state, description, image } = req.body;
    const cartItemId = generateId("cart");
    const now = Date.now();

    await query(
      `INSERT INTO cart (cartItemId, userId, productId, name, price, category, state, description, image, quantity, addedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
      [cartItemId, userId, id || 0, name, price, category, state, description, image, now]
    );

    res.json({ success: true, cartItemId });
  } catch (error) {
    console.error("Cart Add Error:", error);
    res.status(500).json({ error: "Failed to add to cart" });
  }
});

router.delete("/cart/:cartItemId", async (req, res) => {
  try {
    const { cartItemId } = req.params;
    await query("DELETE FROM cart WHERE cartItemId = ?", [cartItemId]);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete item" });
  }
});

router.post("/orders", async (req, res) => {
  const { userId, customerName, customerEmail } = req.body;
  if (typeof userId !== "string" || !userId || typeof customerName !== "string" || !customerName.trim() || typeof customerEmail !== "string" || !customerEmail.includes("@")) {
    return res.status(400).json({ error: "Valid customer details are required" });
  }
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [items] = await connection.execute("SELECT * FROM cart WHERE userId = ? FOR UPDATE", [userId]);
    if (!items.length) {
      await connection.rollback();
      return res.status(409).json({ error: "Your cart is empty or has already been checked out" });
    }
    const totalCents = items.reduce((sum, item) => sum + Math.round(Number(item.price) * 100) * Number(item.quantity), 0);
    if (!Number.isSafeInteger(totalCents) || totalCents <= 0) throw new Error("Invalid cart total");
    const orderId = generateId("ord");
    await connection.execute(
      "INSERT INTO orders (orderId, userId, customerName, customerEmail, totalAmount, items, paymentStatus, createdAt) VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)",
      [orderId, userId, customerName.trim(), customerEmail.trim(), totalCents / 100, JSON.stringify(items), Date.now()]
    );
    await connection.execute("DELETE FROM cart WHERE userId = ?", [userId]);
    await connection.commit();
    res.json({ success: true, orderId, paymentStatus: "pending", message: "Order saved; payment requires verification" });
  } catch (error) {
    await connection.rollback();
    console.error("Order Error:", error);
    res.status(500).json({ error: "Failed to process order" });
  } finally {
    connection.release();
  }
});

router.get("/models", async (req, res) => {
  try {
    const payload = await catalogCache.get("models", async () => {
      const models = await query("SELECT * FROM temple_models ORDER BY createdAt DESC");
      return JSON.stringify(
      models.map((m) => ({
        id: m.modelId,
        templeName: m.templeName,
        modelUrl: m.modelUrl,
        thumbnailUrl: m.thumbnailUrl,
        createdBy: m.createdBy,
        status: m.status,
        description: m.description,
        createdAt: { seconds: Math.floor(Number(m.createdAt) / 1000) },
      }))
      );
    });
    res.set("Cache-Control", "public, max-age=0, must-revalidate");
    res.type("json").send(payload);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch models" });
  }
});

router.post("/models", requireAdmin, async (req, res) => {
  try {
    const { templeName, modelUrl, thumbnailUrl, createdBy, description } = req.body;
    const modelId = generateId("mdl");
    const now = Date.now();

    await query(
      `INSERT INTO temple_models (modelId, templeName, modelUrl, thumbnailUrl, createdBy, status, description, createdAt)
       VALUES (?, ?, ?, ?, ?, 'completed', ?, ?)`,
      [modelId, templeName, modelUrl, thumbnailUrl || "", createdBy, description || "", now]
    );

    // Award points if createdBy user exists
    if (createdBy) {
      await query("UPDATE users SET points = points + 100 WHERE uid = ?", [createdBy]);
    }

    res.json({ success: true, modelId });
  } catch (error) {
    res.status(500).json({ error: "Failed to save model" });
  }
});

router.put("/models/:modelId", requireAdmin, async (req, res) => {
  try {
    const { modelId } = req.params;
    const { templeName, modelUrl, thumbnailUrl, status, description } = req.body;
    await query(
      `UPDATE temple_models SET
        templeName = COALESCE(?, templeName),
        modelUrl = COALESCE(?, modelUrl),
        thumbnailUrl = COALESCE(?, thumbnailUrl),
        status = COALESCE(?, status),
        description = COALESCE(?, description)
      WHERE modelId = ? OR id = ?`,
      [templeName, modelUrl, thumbnailUrl, status, description, modelId, modelId]
    );
    res.json({ success: true, message: "Model updated successfully" });
  } catch (error) {
    console.error("Update Model Error:", error);
    res.status(500).json({ error: "Failed to update model" });
  }
});

router.delete("/models/:modelId", requireAdmin, async (req, res) => {
  try {
    const { modelId } = req.params;
    await query("DELETE FROM temple_models WHERE modelId = ? OR id = ?", [modelId, modelId]);
    res.json({ success: true, message: "Model deleted successfully" });
  } catch (error) {
    console.error("Delete Model Error:", error);
    res.status(500).json({ error: "Failed to delete model" });
  }
});

// ==========================================
// 7. HERITAGE TEMPLES MASTER CRUD
// ==========================================
router.get("/temples", async (req, res) => {
  try {
    const payload = await catalogCache.get("temples", async () => {
      const rows = await query("SELECT * FROM temples ORDER BY name ASC");
      const temples = rows.map((r) => {
        let restorationDetails = [];
        try {
          restorationDetails = typeof r.restorationDetails === "string" ? JSON.parse(r.restorationDetails) : r.restorationDetails || [];
        } catch (e) {
          restorationDetails = [];
        }

        return {
          id: r.templeId,
          templeId: r.templeId,
          name: r.name,
          state: r.state,
          region: r.region,
          location: r.location,
          image: r.image || "/images/restoration/ram-after.png",
          model: r.modelUrl || "/models/RamMandir.glb",
          modelUrl: r.modelUrl || "/models/RamMandir.glb",
          category: r.category || "Historical Temple",
          description: r.description || "",
          deity: r.deity || "",
          builtYear: r.builtYear || "",
          architecturalStyle: r.architecturalStyle || "",
          restoration: {
            before: r.restorationBefore || "/images/restoration/ram-before.png",
            after: r.restorationAfter || "/images/restoration/ram-after.png",
            beforeYear: r.restorationBeforeYear || "1900",
            afterYear: r.restorationAfterYear || "2024",
            text: r.restorationText || r.description,
            beforeLabel: r.restorationBeforeLabel || "Historical Precinct",
            afterLabel: r.restorationAfterLabel || "Restored Sanctuary",
            details: restorationDetails,
          },
          createdAt: r.createdAt,
          updatedAt: r.updatedAt,
        };
      });
      return JSON.stringify(temples);
    });
    res.set("Cache-Control", "public, max-age=0, must-revalidate");
    res.type("json").send(payload);
  } catch (error) {
    console.error("Fetch Temples Error:", error);
    res.status(500).json({ error: "Failed to fetch temples" });
  }
});

router.post("/temples", requireAdmin, async (req, res) => {
  try {
    const {
      templeId,
      name,
      state,
      region = "North",
      location,
      image,
      modelUrl,
      category = "Historical Temple",
      description,
      deity,
      builtYear,
      architecturalStyle,
      restorationBefore,
      restorationAfter,
      restorationBeforeYear,
      restorationAfterYear,
      restorationBeforeLabel,
      restorationAfterLabel,
      restorationText,
      restorationDetails,
    } = req.body;

    if (!name || !state || !location) {
      return res.status(400).json({ error: "Temple Name, State, and Location are required." });
    }

    const cleanId = (templeId || name.toLowerCase().replace(/[^a-z0-9]/g, "_")).replace(/^_+|_+$/g, "") || generateId("temple");
    const now = Date.now();
    const detailsJson = Array.isArray(restorationDetails)
      ? JSON.stringify(restorationDetails)
      : typeof restorationDetails === "string"
      ? restorationDetails
      : JSON.stringify([]);

    await query(
      `INSERT INTO temples (
        templeId, name, state, region, location, image, modelUrl, category, description,
        deity, builtYear, architecturalStyle, restorationBefore, restorationAfter,
        restorationBeforeYear, restorationAfterYear, restorationBeforeLabel, restorationAfterLabel,
        restorationText, restorationDetails, createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        cleanId,
        name,
        state,
        region,
        location,
        image || "/images/restoration/ram-after.png",
        modelUrl || "/models/RamMandir.glb",
        category,
        description || "",
        deity || "",
        builtYear || "",
        architecturalStyle || "",
        restorationBefore || image || "/images/restoration/ram-before.png",
        restorationAfter || image || "/images/restoration/ram-after.png",
        restorationBeforeYear || "1900",
        restorationAfterYear || "2024",
        restorationBeforeLabel || "Historical State",
        restorationAfterLabel || "Preserved Sanctuary",
        restorationText || description || "",
        detailsJson,
        now,
        now,
      ]
    );

    res.json({ success: true, templeId: cleanId, message: "Temple successfully registered into heritage catalog!" });
  } catch (error) {
    console.error("Create Temple Error:", error);
    res.status(500).json({ error: error.message || "Failed to create temple" });
  }
});

router.put("/temples/:templeId", requireAdmin, async (req, res) => {
  try {
    const { templeId } = req.params;
    const {
      name,
      state,
      region,
      location,
      image,
      modelUrl,
      category,
      description,
      deity,
      builtYear,
      architecturalStyle,
      restorationBefore,
      restorationAfter,
      restorationBeforeYear,
      restorationAfterYear,
      restorationBeforeLabel,
      restorationAfterLabel,
      restorationText,
      restorationDetails,
    } = req.body;

    const now = Date.now();
    const detailsJson = Array.isArray(restorationDetails)
      ? JSON.stringify(restorationDetails)
      : typeof restorationDetails === "string"
      ? restorationDetails
      : null;

    await query(
      `UPDATE temples SET 
        name = COALESCE(?, name),
        state = COALESCE(?, state),
        region = COALESCE(?, region),
        location = COALESCE(?, location),
        image = COALESCE(?, image),
        modelUrl = COALESCE(?, modelUrl),
        category = COALESCE(?, category),
        description = COALESCE(?, description),
        deity = COALESCE(?, deity),
        builtYear = COALESCE(?, builtYear),
        architecturalStyle = COALESCE(?, architecturalStyle),
        restorationBefore = COALESCE(?, restorationBefore),
        restorationAfter = COALESCE(?, restorationAfter),
        restorationBeforeYear = COALESCE(?, restorationBeforeYear),
        restorationAfterYear = COALESCE(?, restorationAfterYear),
        restorationBeforeLabel = COALESCE(?, restorationBeforeLabel),
        restorationAfterLabel = COALESCE(?, restorationAfterLabel),
        restorationText = COALESCE(?, restorationText),
        restorationDetails = COALESCE(?, restorationDetails),
        updatedAt = ?
      WHERE templeId = ? OR id = ?`,
      [
        name,
        state,
        region,
        location,
        image,
        modelUrl,
        category,
        description,
        deity,
        builtYear,
        architecturalStyle,
        restorationBefore,
        restorationAfter,
        restorationBeforeYear,
        restorationAfterYear,
        restorationBeforeLabel,
        restorationAfterLabel,
        restorationText,
        detailsJson,
        now,
        templeId,
        templeId,
      ]
    );

    res.json({ success: true, message: "Temple record updated successfully" });
  } catch (error) {
    console.error("Update Temple Error:", error);
    res.status(500).json({ error: "Failed to update temple" });
  }
});

router.delete("/temples/:templeId", requireAdmin, async (req, res) => {
  try {
    const { templeId } = req.params;
    await query("DELETE FROM temples WHERE templeId = ? OR id = ?", [templeId, templeId]);
    res.json({ success: true, message: "Temple deleted successfully" });
  } catch (error) {
    console.error("Delete Temple Error:", error);
    res.status(500).json({ error: "Failed to delete temple" });
  }
});

// ==========================================
// 8. ADMIN DASHBOARD & SYSTEM STATS
// ==========================================
router.get("/admin/stats", requireAdmin, async (req, res) => {
  try {
    // Single round-trip instead of 7 sequential COUNT queries
    const [s] = await query(
      `SELECT
        (SELECT COUNT(*) FROM temples) AS temples,
        (SELECT COUNT(*) FROM temple_models) AS models,
        (SELECT COUNT(*) FROM users) AS users,
        (SELECT COUNT(*) FROM users WHERE role = 'volunteer') AS volunteers,
        (SELECT COUNT(*) FROM volunteer_requests WHERE status = 'pending') AS pendingRequests,
        (SELECT COUNT(*) FROM orders) AS orders,
        (SELECT COALESCE(SUM(totalAmount), 0) FROM orders WHERE paymentStatus = 'success') AS revenue,
        (SELECT COUNT(*) FROM blogs) AS blogs`
    );

    res.json({
      totalTemples: Number(s.temples) || 0,
      totalModels: Number(s.models) || 0,
      totalUsers: Number(s.users) || 0,
      totalVolunteers: Number(s.volunteers) || 0,
      pendingRequests: Number(s.pendingRequests) || 0,
      totalOrders: Number(s.orders) || 0,
      totalRevenue: Number(s.revenue || 0),
      totalBlogs: Number(s.blogs) || 0,
      serverUptimeSec: Math.floor(process.uptime()),
    });
  } catch (error) {
    console.error("Admin Stats Error:", error);
    res.status(500).json({ error: "Failed to fetch admin stats" });
  }
});

router.get("/admin/system", requireAdmin, async (req, res) => {
  try {
    const modelsDir = path.join(process.cwd(), "public", "models");
    let availableLocalModels = [];
    if (fs.existsSync(modelsDir)) {
      availableLocalModels = fs.readdirSync(modelsDir).filter((f) => f.endsWith(".glb") || f.endsWith(".gltf"));
    }

    res.json({
      nodeVersion: process.version,
      platform: process.platform,
      uptimeSeconds: Math.floor(process.uptime()),
      memoryUsageMB: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
      database: "MySQL 8.x / MariaDB (XAMPP Port 3307)",
      databaseName: "mandir_xr_db",
      availableLocalModels,
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch system info" });
  }
});

// ==========================================
// 9. AI HISTORIAN & DESCRIPTIONS
// ==========================================
router.post("/chat", async (req, res) => {
  try {
    const { message } = req.body;
    if (typeof message !== "string" || !message.trim() || message.length > 4000) return res.status(400).json({ error: "Message must contain 1-4000 characters" });

    const groqKey = process.env.GROQ_API_KEY;
    if (groqKey && !groqKey.includes("xxxx")) {
      try {
        const groq = getGroq(groqKey);
        const completion = await groq.chat.completions.create({
          model: "llama-3.1-8b-instant",
          messages: [
            {
              role: "system",
              content:
                "You are MandirAI, an enthusiastic and scholarly digital historian. Answer ONLY about Indian temples, ancient monuments, Sanatana Dharma architecture, and cultural heritage. Provide culturally respectful and rich responses. If asked unrelated questions, politely redirect to Indian heritage.",
            },
            { role: "user", content: message },
          ],
          temperature: 0.7,
          max_tokens: 512,
        });

        return res.json({ reply: completion.choices[0].message.content });
      } catch (err) {
        console.warn("Groq API call failed, falling back to local historian knowledge:", err.message);
      }
    }

    // Intelligent fallback response
    const msg = message.toLowerCase();
    let reply = "Greetings from MandirXR! I am MandirAI, your digital historian. Ask me about India's architectural marvels, sacred mandirs, Nagara and Dravidian architecture, or restoration projects across the states.";

    if (msg.includes("ram mandir") || msg.includes("ayodhya")) {
      reply = "The Ram Janmabhoomi Mandir in Ayodhya is crafted in traditional Nagara style architecture using Bansi Paharpur pink sandstone without any iron or steel, designed for a lifespan exceeding 1,000 years. Its Garbhagriha houses Ram Lalla carved from ancient Shaligram stone.";
    } else if (msg.includes("konark") || msg.includes("sun temple")) {
      reply = "Konark Sun Temple in Odisha is built in the shape of a colossal chariot dedicated to Surya, with 24 intricately carved stone wheels acting as precise sundials, pulled by seven horses representing the days of the week.";
    } else if (msg.includes("kedarnath")) {
      reply = "Kedarnath Temple, nestled in the Garhwal Himalayas at 3,583 meters, is dedicated to Lord Shiva as one of the 12 Jyotirlingas. Built of massive grey granite slabs using interlocking joinery, it miraculously survived the 2013 flash floods.";
    } else if (msg.includes("golden temple") || msg.includes("amritsar")) {
      reply = "Harmandir Sahib (The Golden Temple) in Amritsar is the holiest Gurdwara of Sikhism. Built with gold plating and surrounded by the sacred Amrit Sarovar, its four entrances symbolize universal openness to people of all faiths, alongside the legendary Langar.";
    } else if (msg.includes("birla mandir")) {
      reply = "Birla Mandirs are modern architectural masterpieces carved from pure white marble across Indian cities (Delhi, Hyderabad, Jaipur). The Hyderabad shrine sits on Naubath Pahad overlooking Hussain Sagar and was constructed from 2,000 tons of Rajasthani marble.";
    } else if (msg.includes("ar") || msg.includes("vr") || msg.includes("xr")) {
      reply = "In MandirXR, you can explore detailed 3D models of temples in Augmented Reality (AR) on your smartphone or step into full Virtual Reality (VR) mode directly through your web browser with WebXR!";
    }

    res.json({ reply });
  } catch (error) {
    console.error("Chat Error:", error);
    res.status(500).json({ error: "Backend error" });
  }
});

router.post("/generate-info", async (req, res) => {
  const { templeName } = req.body;
  res.json({
    description: `A magnificent testament to Indian heritage, ${templeName || "this temple"} exhibits classical architecture with sacred sanctums (Garbhagriha), pillared halls (Mandapa), and intricately carved spires (Shikhara/Vimana) reflecting centuries of spiritual devotion and astronomical alignment.`,
  });
});

export default router;
