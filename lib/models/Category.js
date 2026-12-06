import mongoose from "mongoose";

const { Schema } = mongoose;

const categorySchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    image: { type: String, default: "", trim: true },
    imagePublicId: { type: String, default: "", trim: true },
    // The storefront category card links to this collection. Optional: when
    // empty, the storefront falls back to a shop search for the category name.
    collectionId: { type: Schema.Types.ObjectId, ref: "Collection", default: null },
    position: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

categorySchema.index({ isDeleted: 1, isActive: 1, position: 1 });

const Category =
  mongoose.models.Category || mongoose.model("Category", categorySchema);

export default Category;
export { Category };
