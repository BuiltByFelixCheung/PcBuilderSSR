import { StrictMode, startTransition } from "react";
import { hydrateRoot } from "react-dom/client";
import { HydratedRouter } from "react-router/dom";
import { initializeLanguageFromDocument } from "@/i18n";

void initializeLanguageFromDocument();

/**
 * Password managers and other browser extensions can mutate the SSR DOM
 * before hydration. React treats those extra nodes/attributes as a hydration
 * mismatch and regenerates the tree. Drop known injected artifacts so the
 * server markup can hydrate cleanly; extensions can re-inject afterwards.
 */
function stripExtensionArtifacts() {
  for (const node of document.querySelectorAll(
    "shark-icon-container, [data-sharkidcontainer]",
  )) {
    node.remove();
  }
  for (const element of document.querySelectorAll(
    "[data-sharkid], [data-sharklabel]",
  )) {
    element.removeAttribute("data-sharkid");
    element.removeAttribute("data-sharklabel");
  }
}

startTransition(() => {
  stripExtensionArtifacts();
  hydrateRoot(
    document,
    <StrictMode>
      <HydratedRouter />
    </StrictMode>,
  );
});
