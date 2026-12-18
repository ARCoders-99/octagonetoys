import mongoose from "mongoose";

const { Schema } = mongoose;

// Gallery items can be images or a video. `images` keeps an image-only mirror
// for cards/carts/OG tags, while `media` holds the ordered gallery shown to
// customers. Video-only fields stay empty on image items.
const mediaSchema = new Schema(
  {
    url: { type: String, required: true, trim: true },
    alt: { type: String, default: "", trim: true },
    publicId: { type: String, default: "", trim: true },
    resourceType: { type: String, enum: ["image", "video"], default: "image" },
    posterUrl: { type: String, default: "", trim: true },
    mimeType: {
      type: String,
      enum: ["video/mp4", "video/webm", "video/quicktime"],
      default: "video/mp4",
    },
    duration: { type: Number, default: 0, min: 0 },
    bytes: { type: Number, default: 0, min: 0 },
  },
  { _id: false }
);

const videoSchema = new Schema(
  {
    url: { type: String, required: true, trim: true },
    publicId: { type: String, default: "", trim: true },
    posterUrl: { type: String, default: "", trim: true },
    alt: { type: String, default: "", trim: true },
    resourceType: { type: String, enum: ["video"], default: "video" },
    mimeType: {
      type: String,
      enum: ["video/mp4", "video/webm", "video/quicktime"],
      default: "video/mp4",
    },
    duration: { type: Number, default: 0, min: 0 },
    bytes: { type: Number, default: 0, min: 0 },
  },
  { _id: false }
);

const optionValueSchema = new Schema(
  {
    label: { type: String, required: true, trim: true },
    color: { type: String, default: "", trim: true },
  },
  { _id: false }
);

const optionSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    kind: { type: String, enum: ["color", "size", "custom"], required: true },
    values: { type: [optionValueSchema], default: [] },
  },
  { _id: false }
);

const variantSelectionSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    value: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const variantSchema = new Schema(
  {
    key: { type: String, required: true, trim: true },
    selections: { type: [variantSelectionSchema], default: [] },
    stock: {
      type: Number,
      default: 0,
      min: 0,
      validate: { validator: Number.isInteger, message: "Variant stock must be an integer" },
    },
    price: {
      type: Number,
      default: null,
      min: 0,
      validate: {
        validator: (value) => value == null || Number.isInteger(value),
        message: "Variant price must be an integer in paisa",
      },
    },
    sku: { type: String, default: "", trim: true },
    isActive: { type: Boolean, default: true },
  },
  { _id: false }
);

const colorImageSchema = new Schema(
  {
    color: { type: String, required: true, trim: true },
    images: { type: [mediaSchema], default: [] },
  },
  { _id: false }
);

// Media attached to a Color/Size/Custom value. `optionKind` keeps the link
// stable when an admin renames the option heading on the storefront.
const optionMediaSchema = new Schema(
  {
    optionName: { type: String, required: true, trim: true },
    optionKind: {
      type: String,
      enum: ["color", "size", "custom"],
      required: true,
    },
    value: { type: String, required: true, trim: true },
    media: { type: [mediaSchema], default: [] },
  },
  { _id: false }
);

const productSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    sku: { type: String, unique: true, sparse: true, trim: true },
    shortDescription: { type: String, default: "", trim: true },
    description: { type: String, default: "", trim: true },

    // Integer paisa values. Never store decimals for money.
    price: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "Price must be an integer in paisa",
      },
    },
    salePrice: {
      type: Number,
      default: null,
      min: 0,
      validate: {
        validator: (value) => value == null || Number.isInteger(value),
        message: "Sale price must be an integer in paisa",
      },
    },
    saleStart: { type: Date, default: null },
    saleEnd: { type: Date, default: null },

    // Image-only mirror for existing consumers (cards, carts, sitemap, OG tags).
    images: { type: [mediaSchema], default: [] },
    // Ordered gallery: images and at most one video in the exact order set in
    // the admin. This is what the storefront gallery renders.
    media: { type: [mediaSchema], default: [] },
    // Legacy standalone video from before the ordered gallery. Kept so old
    // documents still render, but new saves always use `media`.
    video: { type: videoSchema, default: null },
    options: { type: [optionSchema], default: [] },
    variants: { type: [variantSchema], default: [] },
    colorImages: { type: [colorImageSchema], default: [] },
    optionMedia: { type: [optionMediaSchema], default: [] },
    hasVariants: { type: Boolean, default: false },
    stock: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "Stock must be an integer",
      },
    },
    lowStockThreshold: { type: Number, default: 5, min: 0 },
    isActive: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: false },
    collectionIds: [{ type: Schema.Types.ObjectId, ref: "Collection" }],
    tags: { type: [String], default: [] },
    ageBuckets: {
      type: [
        {
          type: String,
          enum: ["0-1", "1-3", "3-6", "6-plus"],
        },
      ],
      default: [],
    },

    // Denormalised review aggregate, recalculated when reviews are approved.
    ratingAverage: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
    soldCount: { type: Number, default: 0, min: 0 },

    isDeleted: { type: Boolean, default: false },
    position: { type: Number, default: 0 },
    metaTitle: { type: String, default: "", trim: true },
    metaDescription: { type: String, default: "", trim: true },
    metaKeywords: { type: [String], default: [] },
  },
  { timestamps: true }
);

productSchema.index({ isDeleted: 1, isActive: 1, isFeatured: 1 });
productSchema.index({ isDeleted: 1, isActive: 1, createdAt: -1 });
productSchema.index({ collectionIds: 1, position: 1 });
productSchema.index({ name: "text", shortDescription: "text", description: "text", tags: "text" });

const Product = mongoose.models.Product || mongoose.model("Product", productSchema);

export default Product;
export { Product };
