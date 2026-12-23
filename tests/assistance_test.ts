import { generate } from "../src/build.ts";
import { citedAnswer } from "../src/assistance/answer.ts";
import { connect } from "../src/assistance/controller.ts";
import { ensure } from "../src/content/validate.ts";
import { EvidenceQuestion } from "../src/render/evidence_question.ts";
import {
  complete,
  docker,
  fixture,
  offline,
  selection,
} from "./fixtures/assistance.ts";

function harness() {
  const adapter = offline();
  const attributes = new Map<string, string>();
  let focus = 0;
  const ui = {
    disclosure: Object.assign(new EventTarget(), { open: false }),
    trigger: {
      focus() {
        focus++;
      },
    },
    submit: Object.assign(new EventTarget(), { textContent: "" }),
    close: new EventTarget(),
    clear: new EventTarget(),
    answer: { innerHTML: "" },
    status: {
      textContent: "",
      setAttribute(key: string, value: string) {
        attributes.set(key, value);
      },
    },
  };
  const state = connect(ui, complete(), adapter.ask);
  function click(name: "submit" | "clear" | "close") {
    ui[name].dispatchEvent(new Event("click"));
  }
  function toggle(open: boolean) {
    ui.disclosure.open = open;
    ui.disclosure.dispatchEvent(new Event("toggle"));
  }
  return {
    ui,
    attributes,
    state,
    click,
    toggle,
    focus: () => focus,
    calls: adapter.calls,
  };
}

Deno.test("explicit activation, cancellation, retry and stale completion", async () => {
  const { ui, state, click, toggle, calls, attributes, focus } = harness();
  ensure(state() === "closed", "initial");
  click("submit");
  toggle(true);
  ensure(state() === "open" && !calls.length, "no automatic submission");
  click("submit");
  ensure(
    state() === "loading" && ui.submit.textContent === "Cancel",
    "loading",
  );
  click("submit");
  ensure(state() === "cancelled" && calls[0].signal.aborted, "abort");
  click("submit");
  calls[0].reply(selection);
  await Promise.resolve();
  ensure(state() === "loading" && !ui.answer.innerHTML, "ignore late answer");
  calls[1].reply(selection);
  await Promise.resolve();
  const html = String(ui.answer.innerHTML);
  ensure(
    state() === "answered" && html.includes("Fixture &lt;choice&gt;") &&
      html.includes(
        docker.canonical + "#three-attempts-for-one-editorial-decision",
      ) &&
      html.includes('href="#claim-cost"') &&
      html.includes('data-source="original"') &&
      EvidenceQuestion(complete()).includes(html),
    "same cited answer",
  );
  ensure(
    !focus() && attributes.get("aria-live") === "polite" &&
      attributes.get("role") === "status" &&
      ui.status.textContent === "Cited answer ready.",
    "short status only",
  );
  click("clear");
  ensure(
    state() === "open" && !ui.answer.innerHTML && !ui.status.textContent,
    "clear",
  );
  click("close");
  ensure(
    state() === "closed" && !ui.disclosure.open && focus() === 1,
    "return focus",
  );
});

Deno.test("failure, service outage, gap and close never expose stale results", async () => {
  const { ui, state, click, toggle, calls } = harness();
  toggle(true);
  for (
    const [i, expected] of ["error", "unavailable", "gap", "gap"].entries()
  ) {
    click("submit");
    if (i === 0) calls[i].fail();
    else {calls[i].reply(
        i === 1
          ? "unavailable"
          : i === 2
          ? "gap"
          : { ...selection, revision: "old" },
      );}
    await Promise.resolve();
    ensure(
      state() === expected && !ui.answer.innerHTML &&
        ui.status.textContent.length < 60 &&
        (expected === "gap" || ui.submit.textContent === "Retry"),
      expected,
    );
  }
  click("submit");
  toggle(false);
  toggle(true);
  calls[4].reply(selection);
  await Promise.resolve();
  ensure(
    calls[4].signal.aborted && state() === "open" && !ui.answer.innerHTML,
    "native close",
  );
  click("submit");
  click("clear");
  calls[5].fail();
  await Promise.resolve();
  ensure(calls[5].signal.aborted && state() === "open", "late failure");
});

Deno.test("reject incomplete, unsupported or mismatched claim and source selections", () => {
  for (const state of ["index-only", "unavailable"] as const) {
    ensure(!citedAnswer(fixture(state), selection), state);
  }
  for (
    const change of [
      (d: ReturnType<typeof complete>) => d.articles[0].cost = null,
      (d: ReturnType<typeof complete>) => d.sources[1].url += "bad",
      (d: ReturnType<typeof complete>) => d.sources[1].revision = "old",
      (d: ReturnType<typeof complete>) =>
        d.articles[0].decision!.sourceIds = ["missing"],
      (d: ReturnType<typeof complete>) =>
        d.articles[0].decision!.supportLocator = "",
    ]
  ) {
    const data = complete();
    change(data);
    ensure(!citedAnswer(data, selection), "unsupported evidence");
  }
  const data = complete();
  ensure(
    !citedAnswer(data, {
      ...selection,
      claimIds: [...selection.claimIds, "invented"],
    }),
    "extra claim",
  );
  data.articles[0].alternatives = [{
    ...data.articles[0].decision!,
    id: "alternative",
  }];
  ensure(
    citedAnswer(data, {
      revision: data.revision,
      claimIds: ["handoff", "choice", "alternative"],
    })?.includes("#claim-alternative"),
    "alternative",
  );
});

Deno.test("public build contains static recovery and only approved scripts", async () => {
  const { files } = await generate(new Date("2026-12-22"));
  const page = new TextDecoder().decode(files.get("/index.html"));
  ensure(
    page.includes('<details><summary id="question">') &&
      !/<form|<script(?![^>]*src=)|Fixture &lt;choice/.test(page),
    "static fallback",
  );
  ensure(
    [...files.keys()].filter((p) => p.endsWith(".js")).sort().join() ===
      "/assets/reading.js,/assets/search.js,/assets/theme.js",
    "public script list",
  );
});

Deno.test("Escape closes from within and restores focus without trapping Tab", () => {
  const { ui, state, toggle, click, calls, focus } = harness();
  const key = (key: string) =>
    ui.disclosure.dispatchEvent(
      Object.assign(new Event("keydown", { cancelable: true }), { key }),
    );
  toggle(true);
  click("submit");
  ensure(key("Tab") && state() === "loading" && !focus(), "Tab remains native");
  ensure(
    !key("Escape") && state() === "closed" && focus() === 1 &&
      calls[0].signal.aborted,
    "keyboard close",
  );
});
