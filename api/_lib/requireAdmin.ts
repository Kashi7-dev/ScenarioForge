import type { VercelRequest, VercelResponse } from "@vercel/node";
import { supabaseAdmin } from "./supabaseAdmin.js";

export interface AuthorizedAdmin {
  id: string;
  email?: string;
}

export async function requireAdmin(
  req: VercelRequest,
  res: VercelResponse,
): Promise<AuthorizedAdmin | null> {
  const authorization = req.headers.authorization;

  if (!authorization?.startsWith("Bearer ")) {
    res.status(401).json({
      error: "Missing or invalid authorization token.",
    });
    return null;
  }

  const accessToken = authorization.slice("Bearer ".length).trim();

  if (!accessToken) {
    res.status(401).json({
      error: "Access token is empty.",
    });
    return null;
  }

  const adminUserId = process.env.SUPABASE_ADMIN_USER_ID;

  if (!adminUserId) {
    res.status(500).json({
      error: "Admin authorization is not configured.",
    });
    return null;
  }

  // Ask Supabase Auth to verify the supplied access token.
  const {
    data: { user },
    error,
  } = await supabaseAdmin.auth.getUser(accessToken);

  if (error || !user) {
    res.status(401).json({
      error: "Your session is invalid or expired. Please sign in again.",
    });
    return null;
  }

  // Only the configured owner/admin account is allowed.
  if (user.id !== adminUserId) {
    res.status(403).json({
      error: "You do not have permission to perform this action.",
    });
    return null;
  }

  return {
    id: user.id,
    email: user.email,
  };
}
