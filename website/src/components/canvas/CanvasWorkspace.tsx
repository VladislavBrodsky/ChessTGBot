"use client";

import { useState } from "react";
import { CANVAS_TEMPLATES } from "./templates";
import type { CanvasTemplate } from "./types";
import { CanvasStudio } from "./CanvasStudio";
import { CanvasLibrary } from "./CanvasLibrary";

export function CanvasWorkspace() {
  const [selectedId, setSelectedId] = useState<string>(CANVAS_TEMPLATES[0].id);
  const [activeTemplate, setActiveTemplate] = useState<CanvasTemplate>(() => ({
    ...CANVAS_TEMPLATES[0],
  }));

  function handleSelectTemplate(newId: string) {
    setSelectedId(newId);
    const tmpl = CANVAS_TEMPLATES.find((t) => t.id === newId);
    if (tmpl) {
      setActiveTemplate({ ...tmpl });
    }
  }

  return (
    <>
      <CanvasStudio
        selectedId={selectedId}
        activeTemplate={activeTemplate}
        onSelectTemplate={handleSelectTemplate}
        onChangeTemplate={setActiveTemplate}
      />
      <CanvasLibrary onSelectTemplate={handleSelectTemplate} />
    </>
  );
}
