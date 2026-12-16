// lib/server/reorder.js
// Shared manual-order persistence for admin drag-and-drop lists.

import { connect } from "@/lib/mongoose";
import { isValidObjectId, toInt } from "@/lib/server/api";

/**
 * Put the submitted ids at the requested global positions, then normalize the
 * remaining documents around them. This keeps paginated lists safe: dragging
 * page 2 does not overwrite the positions saved for page 1.
 */
export async function applyManualOrder(Model, ids, start = 0) {
  await connect();

  if (!Array.isArray(ids) || !ids.length) {
    return { error: "No order was provided" };
  }

  const requested = ids.map(String);
  if (requested.some((id) => !isValidObjectId(id))) {
    return { error: "Invalid item id" };
  }

  const uniqueIds = [...new Set(requested)];
  if (uniqueIds.length !== requested.length) {
    return { error: "Duplicate item id" };
  }

  const documents = await Model.find({ isDeleted: false })
    .select("_id")
    .sort({ position: 1, createdAt: -1 })
    .lean();

  const knownIds = new Set(documents.map((item) => String(item._id)));
  if (uniqueIds.some((id) => !knownIds.has(id))) {
    return { error: "One or more items were not found" };
  }

  const orderedIds = documents.map((item) => String(item._id));
  const safeStart = Math.max(0, toInt(start, 0));

  uniqueIds.forEach((id, index) => {
    const currentIndex = orderedIds.indexOf(id);
    if (currentIndex === -1) return;

    orderedIds.splice(currentIndex, 1);
    const targetIndex = Math.min(safeStart + index, orderedIds.length);
    orderedIds.splice(targetIndex, 0, id);
  });

  if (orderedIds.length) {
    await Model.bulkWrite(
      orderedIds.map((id, index) => ({
        updateOne: {
          filter: { _id: id },
          update: { $set: { position: index } },
        },
      }))
    );
  }

  return { updated: uniqueIds.length, total: orderedIds.length };
}
