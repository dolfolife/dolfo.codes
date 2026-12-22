/// <reference lib="dom" />
/// <reference lib="dom.iterable" />
if (navigator.clipboard?.writeText) {
  for (const code of document.querySelectorAll("article pre > code")) {
    const pre = code.parentElement;
    if (!pre) continue;
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "Copy code";
    const status = document.createElement("span");
    status.setAttribute("role", "status");
    pre.before(button, status);
    button.addEventListener("click", async () => {
      status.textContent = "";
      try {
        await navigator.clipboard.writeText(code.textContent ?? "");
        status.textContent = " Copied";
      } catch {
        status.textContent =
          " Copy failed. Select the code to copy it manually.";
      }
    });
  }
}
