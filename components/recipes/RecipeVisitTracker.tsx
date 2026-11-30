"use client";

import { useEffect, useRef } from "react";

export default function RecipeVisitTracker({ recipeId }: { recipeId: string }) {
  const eventId = useRef<string | null>(null);

  useEffect(() => {
    eventId.current ??= crypto.randomUUID();
    void fetch("/api/recipes/recipe-visits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider: "themealdb", recipeId, eventId: eventId.current }),
      keepalive: true,
    }).catch(() => {
      // Tracking is best effort so the recipe stays usable.
    });
  }, [recipeId]);

  return null;
}
