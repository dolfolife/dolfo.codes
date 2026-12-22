---
{
  "id": "ai-retrospective",
  "slug": "a-year-of-building-with-ai",
  "topics": [
    "ai"
  ],
  "version": 1,
  "language": "en",
  "author": "dolfo",
  "type": "article",
  "markdownApproved": false,
  "status": "draft",
  "visibility": "private",
  "title": "A Year of Building With AI: How My Approach to Software Is Changing",
  "summary": "Lessons from connecting AI-assisted development, product capabilities, and the workflows around them.",
  "tags": [
    "AI",
    "software engineering",
    "delegation",
    "workflows"
  ],
  "cover": {
    "image": "/images/year-building-ai/workbench.svg",
    "alt": "An engineering workbench connects ideas, reference material, projects, bounded agents, evidence, and a human decision.",
    "caption": "The workbench I am learning to build: context and evidence surround the work."
  }
}
---

The coding agent had prepared files, but it could not find Node. The command environment had an empty `PATH`. It was a small failure with a useful lesson: giving an agent a task does not make the environment around that task disappear.

The adapter now supplies the executable directories it needs while keeping the rest of the command environment restricted. A later live run completed the fixture tests. That result did not prove every future change correct, but it made a prerequisite explicit and testable. It also changed the question I ask when something fails. I look at the objective, context, tools, boundaries, and evidence around the agent, not only at its response.

Over the past year, I have been connecting three areas that I used to consider more separately: using AI to help build software, putting AI capabilities inside products, and designing the processes around both. I am still experimenting. This is a reflection on what has changed in my practice, not a claim that autonomous software development is solved.

## From a testing companion to a workbench

In my [2023 post about test-driven development](/posts/test-drive-development/), I imagined AI as a testing companion that could suggest cases and help uncover edge cases. That was an earlier idea, not a description of a system I had already built. I still like the idea, with the same caveat I had for TDD: a test is valuable when it checks behavior that matters to users. Generating more tests does not settle which behavior matters, whether the test is trustworthy, or what to do when it fails.

My view has widened from an assistant answering a question to a workbench where a person and tools can work through a bounded outcome. Sometimes that still means a conversation. I describe a problem, consider a suggestion, implement it, test it, and bring the result back for another iteration. The diagram is illustrative; it is not a timeline or a record of every project.

![Sequence showing a human giving context to an AI assistant, the assistant suggesting a change to a developer, the developer implementing and testing, and feedback leading to revision.](/images/year-building-ai/conversation-loop.svg)

*An illustrative conversation loop: feedback changes the next suggestion.* [Editable diagram source](/images/year-building-ai/conversation-loop.mmd).

I have also started delegating more preparation. The difference is that the work needs a place to happen and a way to return. A good answer in a chat is useful; a concrete patch, its base revision, relevant checks, and an honest account of uncertainty are easier to review as engineering work.

![Five overlapping changes in practice: assistance, collaboration, bounded delegation, verification, and adaptive workflows.](/images/year-building-ai/practice-map.svg)

*These are overlapping practices, shown as a conceptual progression rather than dated milestones.*

## Different projects ask different questions

The projects I work on make the distinction clearer. Monara is my most advanced AI-enabled application and uses models through AWS Bedrock. It illustrates AI inside an application, behind product-specific controls. AI Hub House explores configurable AI capabilities for families and also needs the ordinary development workflow of a personal project. Steps to Learn is intended to support teacher content preparation and learning experiences. Those intentions should not be confused with evidence that every planned capability is deployed.

Dolfo Blog has a different set of needs: editorial strategy, content preparation, marketing, and social-media drafts. YAAP explores reusable agentic capabilities and processes that adapt to the work. Home Lab is a working local reference application for managing projects, agent roles, work, evidence, and decisions.

![Home Lab connects development work across YAAP, Monara, AI Hub House, Steps to Learn, and Dolfo Blog; product AI capabilities and their permissions are shown separately.](/images/year-building-ai/ecosystem.svg)

*One development workbench can support several projects; customer-facing capabilities remain inside their own product boundaries.*

These are related needs, but they are not interchangeable. An agent preparing a change to a product does not thereby gain permission to read that product's customer data or act on a customer's behalf. Product capabilities need their own context, controls, and authorization. A development workspace is not a skeleton key, no matter how helpful the assistant sounds.

The distinction also helps me think about interfaces. I want a product capability to expose a useful, bounded operation while the product owns the details of its data and decisions. A deep interface gives the caller something meaningful to do without requiring it to know every internal step. The same principle applies to preparation: ask for a reviewable change, not a performance of every command an agent might type.

## Context and delegation are engineering work

In [Delegating and Sponsoring](/posts/delegating-sponsoring/), I wrote that delegation involves responsibility, authority, clear expectations, and feedback. Working with an agent makes those elements visible in a different way. An agent is not a teammate whose career I am sponsoring, but the structure of the work still matters: what outcome am I asking for, what information is relevant, what can be changed, and how will I know what happened?

Home Lab makes my current preparation loop explicit. I can start from an issue or a written objective, capture files and folders as context, prepare an isolated checkout of committed source, and dispatch a coding agent. The result is a patch and checks for human review. Attached files preserve their paths and remain separate from the proposed patch. Their integrity is checked and bound to the review evidence. Reference material gives the agent context; it does not give it additional authority.

![Sequence showing a human submitting an objective to Home Lab, context capture, isolated checkout, agent preparation, independent checks, human review, and a rework branch or recorded decision.](/images/year-building-ai/home-lab-loop.svg)

*The local preparation loop ends with a recorded review decision. Rework returns to preparation; release actions are separate.* [Editable diagram source](/images/year-building-ai/home-lab-loop.mmd).

Accepting a prepared result records that review decision. Home Lab does not currently merge, deploy, publish, or send messages. Those are different effects and need their own decisions. A reviewed patch is a meaningful outcome, but it is not the same fact as software reaching a user.

This also changes how I think about context. More material is not automatically better. The useful question is whether the agent can find the facts and constraints needed for the objective without confusing reference data with instructions. Retrospectives led to clearer context navigation and controlled source exports, alongside automated checks and adapter tests. Those are less glamorous than a clever prompt, but they make the work easier to repeat and inspect.

## A report is not the same as evidence

The empty `PATH` was one reliability lesson. Another came from retries: an idempotent retry should return the existing admission even if the queue is now full. Applying the queue limit first broke that expectation. The fix made the order of those decisions explicit and added coverage for it. A retry is part of the contract with the caller, not an afterthought for the happy path.

A third lesson is to distinguish a test an agent says it ran from evidence the surrounding system independently checked. Home Lab can check properties such as diff hygiene and context integrity independently; live application tests remain marked as agent-reported. Neither a clean diff nor an agent's confident summary proves functional correctness. I want the reviewer to see what was checked, by whom or what, and what remains unknown.

This is also why I am interested in Elastic Engineering as described in the material behind YAAP: allocate bounded execution to an outcome, evaluate it independently, and pay attention to human effort, lead time, quality, and total cost. The related model connects intent, context, capability, authority, and evaluation. I find it useful as an operating direction, not as a promise of a particular productivity gain. Whether the economics improve is something to measure against real outcomes and rework.

## The workflow must fit the business

I once described an integration process with ten stages and several teams. Engineering occupied stages four through six. Completion also depended on contracts and license updates. A generic TODO / DOING / DONE board hid the handoffs and made “done” ambiguous: did we mean the code was ready, or that the integration could actually proceed?

An agentic platform for that work needs the domain's stages, owners, evidence, and decisions. A case waiting for a contract needs to say who owns the next action and why it is waiting. Engineering evidence can be complete while the overall outcome remains open. Some reviews may happen in parallel, and a platform cannot simply make an external counterparty sign faster.

This reminds me of cloud adoption. Moving an existing process onto new technology captures only part of its potential. The interesting question is what becomes possible when the process itself changes. For example, instead of asking an agent to move a generic ticket across a board, I can design a case that presents the right evidence to each owner and records the decision that actually advances the outcome. That is a design hypothesis, not proof of better ROI or velocity.

The user experience matters here. An engineering reviewer needs the patch and test evidence; a legal reviewer needs the relevant terms and decision history. Both need a truthful view of the same outcome, without being forced to navigate each other's entire toolbox. As with the [team modes](/posts/team-modes/) I have written about, the process should fit the situation rather than expect every situation to fit one process.

## Keep judgment in the loop, then learn

My starting point is human review around uncertain decisions. I want to relax specific gates only when evidence supports doing so for that kind of action, under those conditions. Trust in one task does not automatically transfer to another with different consequences or data. Feedback should improve the system, and changes to authority deserve their own deliberate review.

I still have questions. How much reviewer attention does a prepared result actually save after rework? Which checks predict useful outcomes? Where does additional context help, and where does it create noise? What would justify automating a particular action? I do not have measured answers for all of them yet.

My next step is to keep making the work and its evidence visible, learn from corrections, and measure outcomes rather than count generated artifacts. The PATH failure was a good reminder: the model may be the most interesting component in the room, but the rest of the system still gets a vote.
