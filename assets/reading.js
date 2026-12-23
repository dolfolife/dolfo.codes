/// <reference lib="dom" />
/// <reference lib="dom.iterable" />
// Highlight the section being read.
const links = [...document.querySelectorAll(".rail a")];
const targets = links.map((a) =>
  document.getElementById(
    decodeURIComponent(a.getAttribute("href")?.slice(1) ?? ""),
  )
);
const mark = () => {
  const now = targets.findLastIndex((h) =>
    h && h.getBoundingClientRect().top < innerHeight * 0.3
  );
  links.forEach((a, i) =>
    i === now
      ? a.setAttribute("aria-current", "true")
      : a.removeAttribute("aria-current")
  );
};
addEventListener("scroll", mark, { passive: true });
mark();

if (navigator.clipboard) {
  for (const box of document.querySelectorAll(".code")) {
    const button = document.createElement("button");
    button.textContent = "Copy";
    const status = document.createElement("span");
    status.setAttribute("role", "status");
    box.append(button, status);
    button.onclick = async () => {
      let result = "Copied";
      try {
        await navigator.clipboard.writeText(
          box.querySelector("code")?.textContent ?? "",
        );
      } catch {
        result = "Select to copy";
      }
      button.textContent = status.textContent = result;
      setTimeout(() => {
        button.textContent = "Copy";
        status.textContent = "";
      }, 2000);
    };
  }
}
