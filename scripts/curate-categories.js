// scripts/curate-categories.js
// One-off curation to match the storefront reference: the first eight category
// cards use the reference names/order and are linked to the matching collections.
// Remaining categories are pushed after them. Safe to run more than once.

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import mongoose from "mongoose";
import { connect } from "../lib/mongoose.js";
import { Category } from "../lib/models/Category.js";
import { Collection } from "../lib/models/Collection.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envCandidates = [
  path.resolve(__dirname, "../.env.local"),
  path.resolve(__dirname, "../../.env.local"),
  path.resolve(process.cwd(), ".env.local"),
];

for (const envPath of envCandidates) {
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, "utf-8").split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith("#")) {
        const [key, ...val] = trimmed.split("=");
        if (key && val.length && !process.env[key.trim()]) {
          process.env[key.trim()] = val.join("=").trim();
        }
      }
    }
    break;
  }
}

const FEATURED = [
  { slug: "play-houses", name: "Play Houses", collectionSlug: "play-houses" },
  { slug: "kitchens-sets", name: "Kitchens Sets", collectionSlug: "kitchens-sets" },
  { slug: "makeup-kits", name: "Makeup Kits", collectionSlug: "makeup-kits" },
  { slug: "building-blocks", name: "Legos", collectionSlug: "building-blocks" },
  { slug: "indoor-games", name: "Indoor Games", collectionSlug: "indoor-games" },
  { slug: "kids-camera", name: "Kids Camera", collectionSlug: "kids-camera" },
  { slug: "gaming-toys", name: "Gaming Toys", collectionSlug: "gaming-toys" },
  { slug: "stuff-toys", name: "Plush Toys", collectionSlug: "stuff-toys" },
];

async function main() {
  await connect();

  const featuredSlugs = new Set(FEATURED.map((item) => item.slug));

  for (const [index, item] of FEATURED.entries()) {
    const collection = await Collection.findOne({
      slug: item.collectionSlug,
      isDeleted: false,
    }).lean();

    const update = {
      name: item.name,
      position: index,
      isActive: true,
      isDeleted: false,
    };
    if (collection) update.collectionId = collection._id;

    const existing = await Category.findOne({ slug: item.slug }).lean();
    if (existing) {
      await Category.updateOne({ _id: existing._id }, { $set: update });
    } else {
      await Category.create({ ...update, slug: item.slug, image: "", imagePublicId: "" });
    }
  }

  // Push every other category after the featured eight, keeping their order.
  const rest = await Category.find({ slug: { $nin: [...featuredSlugs] }, isDeleted: false })
    .sort({ position: 1, createdAt: 1 })
    .lean();

  let position = 100;
  for (const category of rest) {
    await Category.updateOne({ _id: category._id }, { $set: { position } });
    position += 1;
  }

  // Hide the leftover generic "Stuff" card if it exists (duplicate of Plush Toys).
  await Category.updateMany(
    { slug: "stuff", name: { $in: ["Stuff", "STUFF"] } },
    { $set: { isActive: false } }
  );

  console.log(`Curated ${FEATURED.length} featured categories; pushed ${rest.length} others after them.`);
  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error("Category curation failed:", error);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
