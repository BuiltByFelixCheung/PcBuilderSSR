/** Runs before paint to avoid a light-theme flash for dark-theme visitors. */
export const themeScript = `(function () {
  try {
    var stored = localStorage.getItem("theme");
    var theme = "light";
    if (stored === "light" || stored === "dark") {
      theme = stored;
    } else if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
      theme = "dark";
    }
    document.documentElement.classList.toggle("dark", theme === "dark");
    var icon = document.querySelector('link[rel="icon"]');
    if (icon) {
      icon.setAttribute(
        "href",
        theme === "dark" ? "/favicon-dark.svg" : "/favicon.svg",
      );
    }
  } catch {
    /* keep the light palette when storage is unavailable */
  }
})();`;
