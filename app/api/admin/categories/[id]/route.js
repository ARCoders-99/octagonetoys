// app/api/admin/categories/[id]/route.js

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
  isValidObjectId,
} from "@/lib/server/api";
import { diffMedia, mediaFromCategory } from "@/lib/productMedia";
import { cleanupRemovedMedia } from "@/lib/server/mediaCleanup";

export const dynamic = "force-dynamic";

async function resolveId(context) {
  const { id } = await context.params;
  return isValidObjectId(id) ? id : null;
}

async function resolveCollectionId(value) {
  if (value === undefined || value === null || value === "" || value === "none") return null;
  if (!isValidObjectId(value)) return "invalid";
  const exists = await Collection.exists({ _id: value, isDeleted: false });
  return exists ? String(value) : "missing";
}

export const GET = withAdminAuth(async (req, context) => {
  try {
    await connect();
    const id = await resolveId(context);
    if (!id) return jsonError("Invalid category ID", 400);

    const category = await Category.findOne({ _id: id, isDeleted: false })
      .populate("collectionId", "name slug")
      .lean();

    if (!category) return jsonError("Category not found", 404);

    return jsonOk({ category });
  } catch (error) {
    return handleApiError(error, "GET /api/admin/categories/[id]");
  }
});

export const PUT = withAdminAuth(async (req, context) => {
  try {
    await connect();
    const id = await resolveId(context);
    if (!id) return jsonError("Invalid category ID", 400);

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") return jsonError("Invalid update payload", 400);

    const existing = await Category.findOne({ _id: id, isDeleted: false }).lean();
    if (!existing) return jsonError("Category not found", 404);

    const updates = {};

    if (body.name !== undefined) {
      if (!String(body.name).trim()) return jsonError("Category name cannot be empty", 400);
      updates.name = String(body.name).trim();
    }
    if (body.slug !== undefined) {
      const slug = slugify(body.slug);
      if (!slug) return jsonError("Invalid slug", 400);
      updates.slug = slug;
    }
    if (body.image !== undefined) updates.image = String(body.image || "").trim();
    if (body.imagePublicId !== undefined) {
      updates.imagePublicId = String(body.imagePublicId || "").trim();
    }
    if (body.isActive !== undefined) updates.isActive = Boolean(body.isActive);

    if (body.collectionId !== undefined) {
      const collectionId = await resolveCollectionId(body.collectionId);
      if (collectionId === "invalid") return jsonError("Invalid collection", 400);
      if (collectionId === "missing") return jsonError("Selected collection was not found", 404);
      updates.collectionId = collectionId ? new mongoose.Types.ObjectId(collectionId) : null;
    }

    if (!Object.keys(updates).length) return jsonError("No updatable fields provided", 400);

    const category = await Category.findOneAndUpdate(
      { _id: id, isDeleted: false },
      { $set: updates },
      { returnDocument: "after", runValidators: true }
    ).lean();

    if (!category) return jsonError("Category not found", 404);

    const removedMedia = diffMedia(
      mediaFromCategory(existing),
      mediaFromCategory(category)
    );
    if (removedMedia.length) {
      try {
        await cleanupRemovedMedia(removedMedia);
      } catch (cleanupError) {
        console.warn("[categories] media cleanup failed:", cleanupError.message);
      }
    }

    return jsonOk({ category });
  } catch (error) {
    return handleApiError(error, "PUT /api/admin/categories/[id]");
  }
});

export const PATCH = PUT;

export const DELETE = withAdminAuth(async (req, context) => {
  try {
    await connect();
    const id = await resolveId(context);
    if (!id) return jsonError("Invalid category ID", 400);

    const category = await Category.findOneAndUpdate(
      { _id: id, isDeleted: false },
      { $set: { isDeleted: true, isActive: false } },
      { returnDocument: "after" }
    );

    if (!category) return jsonError("Category not found", 404);

    return jsonOk({ message: "Category deleted" });
  } catch (error) {
    return handleApiError(error, "DELETE /api/admin/categories/[id]");
  }
});
