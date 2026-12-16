// app/api/admin/categories/route.js

import mongoose from "mongoose";
import { connect } from "@/lib/mongoose";
import Category from "@/lib/models/Category";
import Collection from "@/lib/models/Collection";
import { withAdminAuth } from "@/lib/middleware/withAdminAuth";
import {
  jsonOk,
  jsonError,
  handleApiError,
  slugify,
  escapeRegex,
  isValidObjectId,
} from "@/lib/server/api";

export const dynamic = "force-dynamic";

async function resolveCollectionId(value) {
  if (value === undefined || value === null || value === "" || value === "none") return null;
  if (!isValidObjectId(value)) return "invalid";
  const exists = await Collection.exists({ _id: value, isDeleted: false });
  return exists ? String(value) : "missing";
}

export const GET = withAdminAuth(async (req) => {
  try {
    await connect();
    const { searchParams } = new URL(req.url);

    const query = { isDeleted: false };
    const search = searchParams.get("search")?.trim();
    const sort = searchParams.get("sort") || "position";
    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");
      query.$or = [{ name: regex }, { slug: regex }];
    }

    const sortMap = {
      position: { position: 1, createdAt: 1 },
      name_asc: { name: 1 },
      name_desc: { name: -1 },
      newest: { createdAt: -1 },
    };

    const categories = await Category.find(query)
      .sort(sortMap[sort] || sortMap.position)
      .limit(200)
      .populate("collectionId", "name slug")
      .lean();

    return jsonOk({ categories });
  } catch (error) {
    return handleApiError(error, "GET /api/admin/categories");
  }
});

export const POST = withAdminAuth(async (req) => {
  try {
    await connect();
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") return jsonError("Invalid request body", 400);

    if (!body.name || !String(body.name).trim()) {
      return jsonError("Category name is required", 400);
    }

    const slug = slugify(body.slug || body.name);
    if (!slug) return jsonError("Could not generate a valid slug", 400);

    const collectionId = await resolveCollectionId(body.collectionId);
    if (collectionId === "invalid") return jsonError("Invalid collection", 400);
    if (collectionId === "missing") return jsonError("Selected collection was not found", 404);

    const category = await Category.create({
      name: String(body.name).trim(),
      slug,
      image: String(body.image || "").trim(),
      imagePublicId: String(body.imagePublicId || "").trim(),
      collectionId: collectionId ? new mongoose.Types.ObjectId(collectionId) : null,
      isActive: body.isActive !== false,
    });

    return jsonOk({ category }, { status: 201 });
  } catch (error) {
    return handleApiError(error, "POST /api/admin/categories");
  }
});
