import mongoose from "mongoose";

const { Schema } = mongoose;

// Tracks assets uploaded through this app. A registry lets the admin UI release
// an upload that was never saved, while preventing arbitrary public IDs from
// being deleted through the cleanup endpoint.
const mediaAssetSchema = new Schema(
  {
    publicId: { type: String, required: true, trim: true },
    url: { type: String, default: "", trim: true },
    resourceType: { type: String, enum: ["image", "video"], required: true },
    folder: { type: String, default: "", trim: true },
    status: { type: String, enum: ["active", "deleted"], default: "active" },
    bytes: { type: Number, default: 0, min: 0 },
    duration: { type: Number, default: 0, min: 0 },
    width: { type: Number, default: 0, min: 0 },
    height: { type: Number, default: 0, min: 0 },
    uploadedBy: { type: String, default: "", trim: true },
  },
  { timestamps: true }
);

mediaAssetSchema.index({ resourceType: 1, publicId: 1 }, { unique: true });

const MediaAsset =
  mongoose.models.MediaAsset || mongoose.model("MediaAsset", mediaAssetSchema);

export default MediaAsset;
export { MediaAsset };
