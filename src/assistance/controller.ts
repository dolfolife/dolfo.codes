import type { PublicEvidence } from "../content/types.ts";
import { citedAnswer, question, type Selection } from "./answer.ts";

export type Adapter = (
  question: string,
  revision: string,
  signal: AbortSignal,
) => Promise<Selection | "gap" | "unavailable">;

const messages = {
  closed: "",
  open: "",
  loading: "Checking evidence…",
  cancelled: "Cancelled.",
  answered: "Cited answer ready.",
  gap: "Insufficient evidence for a supported answer.",
  unavailable: "Assistance unavailable. Try again or browse writing.",
  error: "Could not check the evidence. Try again.",
};
type State = keyof typeof messages;

// Offline harness only. Keep the static disclosure and source links outside
// the two dynamic output nodes. Native buttons supply keyboard activation.
interface Controls {
  disclosure: EventTarget & { open: boolean };
  trigger: { focus(): void };
  submit: EventTarget & { textContent: string | null };
  clear: EventTarget;
  close: EventTarget;
  status: {
    textContent: string | null;
    setAttribute(name: string, value: string): void;
  };
  answer: { innerHTML: string };
}

export function connect(ui: Controls, evidence: PublicEvidence, ask: Adapter) {
  let state: State = "closed";
  let active: AbortController | undefined;
  ui.status.setAttribute("role", "status");
  ui.status.setAttribute("aria-live", "polite");

  function show(next: State, answer = "") {
    state = next;
    ui.submit.textContent = next === "loading"
      ? "Cancel"
      : next === "error" || next === "unavailable" || next === "cancelled"
      ? "Retry"
      : "Ask";
    ui.answer.innerHTML = answer;
    ui.status.textContent = messages[next];
  }

  function reset(next: State) {
    active?.abort();
    active = undefined;
    show(next);
  }
  function toggle() {
    if (!ui.disclosure.open) reset("closed");
    else if (state === "closed") show("open");
  }
  toggle();
  ui.disclosure.addEventListener("toggle", toggle);
  function close() {
    ui.disclosure.open = false;
    reset("closed");
    ui.trigger.focus();
  }
  ui.close.addEventListener("click", close);
  ui.disclosure.addEventListener("keydown", (event) => {
    if (
      ui.disclosure.open && "key" in event && event.key === "Escape" &&
      !event.defaultPrevented
    ) {
      event.preventDefault();
      close();
    }
  });
  ui.clear.addEventListener(
    "click",
    () => reset(ui.disclosure.open ? "open" : "closed"),
  );
  ui.submit.addEventListener("click", async () => {
    if (!ui.disclosure.open) return;
    if (active) return reset("cancelled");
    const request = active = new AbortController();
    const revision = evidence.revision;
    show("loading");
    try {
      const result = await ask(question, revision, request.signal);
      if (active !== request || !ui.disclosure.open) return;
      if (result === "unavailable" || result === "gap") return show(result);
      const html = revision === evidence.revision &&
        citedAnswer(evidence, result);
      if (html) show("answered", html);
      else show("gap");
    } catch {
      if (active === request && ui.disclosure.open) show("error");
    } finally {
      if (active === request) active = undefined;
    }
  });
  return () => state;
}
