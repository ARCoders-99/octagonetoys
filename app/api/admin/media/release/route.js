// app/api/admin/media/release/route.js
// Deletes an upload that was removed before its product/category was saved,
// but only after confirming no document references it.

import { withAdminAuth } from "@/lib/middleware/withAdminAuth";
import { jsonOk, jsonError, handleApiError } from "@/lib/server/api";
import { cleanupRemovedMedia } from "@/lib/server/mediaCleanup";
import { normalizeMediaAsset } from "@/lib/productMedia";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = withAdminAuth(async (req) => {
  try {
    const body = await req.json().catch(() => null);
    const asset = normalizeMediaAsset(body);
    if (!asset) return jsonError("Invalid media details", 400);

    const [result] = await cleanupRemovedMedia([asset], {
      requireRegistered: true,
    });

    return jsonOk(result);
  } catch (error) {
    return handleApiError(error, "POST /api/admin/media/release");
  }
});
