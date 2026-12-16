"use client";

import { useCallback, useRef, useState } from "react";

// Native HTML drag support shared by the admin product, collection and category lists.
// It keeps the dragged id in a ref so drop handlers always see the current drag,
// even while React re-renders the list.
export function useDragReorder(reorderItems) {
  const dragIdRef = useRef("");
  const [draggingId, setDraggingId] = useState("");

  const onDragStart = useCallback((event, id) => {
    dragIdRef.current = id;
    setDraggingId(id);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", id);
  }, []);

  const onDragOver = useCallback((event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  }, []);

  const onDrop = useCallback(
    (event, targetId) => {
      event.preventDefault();
      const sourceId = dragIdRef.current || event.dataTransfer.getData("text/plain");

      if (sourceId && sourceId !== targetId) {
        reorderItems(sourceId, targetId);
      }

      dragIdRef.current = "";
      setDraggingId("");
    },
    [reorderItems]
  );

  const onDragEnd = useCallback(() => {
    dragIdRef.current = "";
    setDraggingId("");
  }, []);

  return { draggingId, onDragStart, onDragOver, onDrop, onDragEnd };
}
