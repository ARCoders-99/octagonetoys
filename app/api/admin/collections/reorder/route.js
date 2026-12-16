// app/api/admin/collections/reorder/route.js

import Collection from "@/lib/models/Collection";
import { withAdminAuth } from "@/lib/middleware/withAdminAuth";
import { handleApiError, jsonError, jsonOk } from "@/lib/server/api";
import { applyManualOrder } from "@/lib/server/reorder";

export const dynamic = "force-dynamic";

export const POST = withAdminAuth(async (req) => {
  try {
    const body = await req.json().catch(() => null);
    if (!body || !Array.isArray(body.ids)) {
      return jsonError("An ordered list of collection ids is required", 400);
    }

    const result = await applyManualOrder(Collection, body.ids, body.start);
    if (result.error) return jsonError(result.error, 400);

    return jsonOk(result);
  } catch (error) {
    return handleApiError(error, "POST /api/admin/collections/reorder");
  }
});
