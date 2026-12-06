// scripts/seed-categories.js
// Creates one storefront category per active collection (linked to that
// collection, using its cover image until a transparent card image is uploaded).
// Safe to run more than once: uses $setOnInsert keyed by slug, so admin edits
// are never overwritten.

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

async function main() {
  await connect();

  const collections = await Collection.find({ isDeleted: false, isActive: true }).lean();
  collections.sort((a, b) => {
    const positionRank = (a.position ?? 0) - (b.position ?? 0);
    if (positionRank !== 0) return positionRank;
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });

  console.log(`Found ${collections.length} active collections.`);

  let created = 0;
  let skipped = 0;

  for (const [index, collection] of collections.entries()) {
    const slug = collection.slug;
    const existing = await Category.findOne({ slug }).lean();
    if (existing) {
      skipped += 1;
      continue;
    }

    await Category.create({
      name: collection.name,
      slug,
      image: "",
      imagePublicId: "",
      collectionId: collection._id,
      position: index,
      isActive: true,
    });
    created += 1;
  }

  console.log(`Categories created: ${created}. Skipped (already existed): ${skipped}.`);
  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error("Category seed failed:", error);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
