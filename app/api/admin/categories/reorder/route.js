// app/api/admin/categories/reorder/route.js

import Category from "@/lib/models/Category";
import { withAdminAuth } from "@/lib/middleware/withAdminAuth";
import { handleApiError, jsonError, jsonOk } from "@/lib/server/api";
import { applyManualOrder } from "@/lib/server/reorder";

export const dynamic = "force-dynamic";

export const POST = withAdminAuth(async (req) => {
  try {
    const body = await req.json().catch(() => null);
    if (!body || !Array.isArray(body.ids)) {
      return jsonError("An ordered list of category ids is required", 400);
    }

    const result = await applyManualOrder(Category, body.ids, body.start);
    if (result.error) return jsonError(result.error, 400);

    return jsonOk(result);
  } catch (error) {
    return handleApiError(error, "POST /api/admin/categories/reorder");
  }
});
