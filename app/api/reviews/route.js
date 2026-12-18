// app/api/reviews/route.js
// Public review submission. New reviews wait for admin approval.

import mongoose from "mongoose";
import { connect } from "@/lib/mongoose";
import Review from "@/lib/models/Review";
import Product from "@/lib/models/Product";
import { getOptionalAuthPayload } from "@/lib/middleware/auth";
import { jsonOk, jsonError, handleApiError, isValidObjectId } from "@/lib/server/api";
import { enforceRateLimit } from "@/lib/server/rateLimit";
import { uploadImage } from "@/lib/server/cloudinary";
import { registerMediaAsset } from "@/lib/server/mediaRegistry";

export async function GET(request) {
  try {
    await connect();
    const { searchParams } = new URL(request.url);
    const productId = searchParams.get("productId");

    if (!isValidObjectId(productId)) {
      return jsonError("A valid productId is required", 400);
    }

    const reviews = await Review.find({
      productId,
      isApproved: true,
      isDeleted: false,
    })
      .sort({ createdAt: -1 })
      .lean();

    return jsonOk({ reviews });
  } catch (error) {
    return handleApiError(error, "GET /api/reviews");
  }
}

export async function POST(request) {
  const limited = enforceRateLimit(request, {
    bucket: "review-submit",
    limit: 5,
    windowMs: 10 * 60 * 1000,
  });
  if (limited) return limited;

  try {
    await connect();

    const contentType = request.headers.get("content-type") || "";
    let body = {};
    let imageFile = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData().catch(() => null);
      if (!formData) return jsonError("Invalid request body", 400);
      body = Object.fromEntries(formData.entries());
      const maybeImage = formData.get("image");
      if (maybeImage && typeof maybeImage !== "string" && Number(maybeImage.size || 0) > 0) {
        imageFile = maybeImage;
      }
    } else {
      body = await request.json().catch(() => null);
      if (!body) return jsonError("Invalid request body", 400);
    }

    const productId = String(body.productId || "");
    if (!isValidObjectId(productId)) {
      return jsonError("A valid product is required", 400);
    }

    const rating = Number(body.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return jsonError("Rating must be between 1 and 5", 400);
    }

    const product = await Product.findOne({
      _id: new mongoose.Types.ObjectId(productId),
      isActive: true,
      isDeleted: false,
    }).select("_id");

    if (!product) {
      return jsonError("Product not found", 404);
    }

    const session = getOptionalAuthPayload(request);
    const authorName = String(body.name || session?.name || "").trim().slice(0, 80);
    if (!authorName) {
      return jsonError("Please enter your name", 400);
    }

    const authorEmail = String(body.email || session?.email || "").trim().toLowerCase().slice(0, 160);
    if (authorEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(authorEmail)) {
      return jsonError("Please enter a valid email address", 400);
    }

    let imageUrl = "";
    let imagePublicId = "";
    if (imageFile) {
      const uploaded = await uploadImage(imageFile, "octagonetoys/reviews");
      imageUrl = uploaded.url || "";
      imagePublicId = uploaded.publicId || "";
      if (imagePublicId) {
        try {
          await registerMediaAsset({
            url: imageUrl,
            publicId: imagePublicId,
            resourceType: "image",
            folder: "octagonetoys/reviews",
            bytes: uploaded.bytes || imageFile.size || 0,
            width: uploaded.width || 0,
            height: uploaded.height || 0,
          });
        } catch (registryError) {
          console.warn("[reviews] media registry failed:", registryError.message);
        }
      }
    }

    const review = await Review.create({
      productId: product._id,
      userId: session?.id && isValidObjectId(session.id) ? session.id : null,
      authorName,
      authorEmail,
      rating,
      title: String(body.title || "").trim().slice(0, 120),
      comment: String(body.comment || "").trim().slice(0, 2000),
      imageUrl,
      imagePublicId,
      isApproved: false,
    });

    return jsonOk(
      {
        review,
        message: "Thank you! Your review will appear after approval.",
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error, "POST /api/reviews");
  }
}
