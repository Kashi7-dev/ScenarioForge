import type { VercelRequest, VercelResponse } from "@vercel/node";
import { requireAdmin } from "../_lib/requireAdmin.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Cache-Control", "no-store, private");

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");

    return res.status(405).json({
      error: "Method not allowed.",
    });
  }

  try {
    const admin = await requireAdmin(req, res);

    if (!admin) {
      return;
    }

    return res.status(200).json({
      authorized: true,
      user: {
        id: admin.id,
        email: admin.email ?? null,
      },
    });
  } catch (error) {
    console.error("Admin verification failed:", error);

    return res.status(500).json({
      error: "Unable to verify administrator.",
    });
  }
}
