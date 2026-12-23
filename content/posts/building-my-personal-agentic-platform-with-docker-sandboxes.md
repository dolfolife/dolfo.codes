---
{
  "id": "docker-sandboxes",
  "slug": "building-my-personal-agentic-platform-with-docker-sandboxes",
  "topics": [
    "platform",
    "ai",
    "orchestration"
  ],
  "version": 1,
  "language": "en",
  "author": "dolfo",
  "type": "article",
  "group": "building",
  "markdownApproved": false,
  "status": "published",
  "visibility": "public",
  "title": "How I use Docker Sandboxes to build my personal agentic platform",
  "publishedAt": "2026-12-18",
  "summary": "Three Codex attempts gave me social drafts for an article nobody had been assigned to write. Here’s how I’m changing that handoff in Home Lab.",
  "tags": [
    "AI",
    "Docker",
    "software engineering",
    "workflows"
  ],
  "projects": [
    "workchoir"
  ],
  "related": [
    "workchoir-origin"
  ]
}
---

I had already asked for two revisions to the LinkedIn drafts when I decided what I wanted to write about. I accepted the work and left a note asking for an article about how I use Docker Sandboxes to build my personal agentic platform.

That was the end of the run. Nobody had been assigned to write the article.

I find this a little funny because one of the topics I had been considering was how we track work when agents do part of it. I had a pretty good example in front of me. If I moved a Jira or Trello card called *Prepare social drafts* to Done, I would agree with the status. Where was the work to write the post?

## Three attempts for one editorial decision

YAAP is where I work on ways to reuse the same agent workflows across my projects. Home Lab is the local application I use to manage the work and review what comes back. For this blog, I wanted to go from a handful of sources to something concrete enough for me to decide whether I had a story worth telling.

The first attempt produced research notes. One observation came from a Docker blog listing about where to keep code while an agent works. The notes made it clear how far that evidence went. Reading a listing about a private clone didn't tell me how well it would work for my projects.

The second attempt turned the research into article proposals. One suggested comparing ways to give an agent access to code. The third produced social drafts, this time around a question I had raised in review. What should a work item tell an agent about the actions it can take?

Those were three separate attempts. Here's what happens on my machine for each one.

![A Home Lab worker gives Codex a read-only snapshot and a dedicated output directory in a fresh Docker Sandboxes microVM. The worker checks the returned files before handoff. Temporal coordinates waits and retries.](/images/docker-sandboxes/attempt.svg)

A worker on the host prepares a snapshot of the context for that step. My local Docker Sandboxes runtime starts Codex in a fresh microVM, a small virtual machine. Codex can read the snapshot and write its result to a dedicated output directory. The host checks the returned files before passing them along.

That last part matters to me. When the proposal step starts, I want it to have the research notes, including the limits of the sources. I don't want the next agent to have to guess what the previous one read.

The wait for me to read a draft belongs to the workflow. Temporal coordinates waits and retries, and PostgreSQL stores Temporal's workflow history. Home Lab keeps its own records in SQLite and local files. I can take my time deciding whether I like an angle without relying on a conversation inside the microVM to remember where we left off.

## What did I just approve?

A card is a useful place to put the objective. Before I let an agent pick it up, I also want to be able to answer three questions.

- **What can it do?** Preparing LinkedIn copy gives it no permission to post on my behalf.
- **What can I check?** I want to follow a claim in a draft back to the research and see whether it came from a vendor's description or something I tried myself.
- **Who gets the result?** If I choose a different topic in review, which brief will the writer receive?

I had left the answer to that last question in a comment. Worse, I had used the same decision to say two things. I was finished reviewing the suggestions, and I wanted to start a new piece of work.

## The handoff I'm designing

I want to make choosing a topic a separate action. In the new design, I review the proposals and choose the topic that goes into a writing brief. Home Lab opens a Developer case, the unit of work I use for a change to a repository. For this blog that means preparing a Markdown file and its illustrations in a separate, isolated Git checkout. The microVM setup I described above applies to the editorial attempts. I don't assume every job runs that way.

![Proposed sequence. I choose a topic, Home Lab opens a Developer case, and I review the files. Release needs separate approval. Home Lab waits until it verifies the public article before the manager prepares final social drafts for my review.](/images/docker-sandboxes/publication.svg)

I still decide whether the article says what I meant and whether to release it. Even after I approve the files, the manager should wait. If the public URL still returns a 404, there's nothing for a reader to open. I want Home Lab to check that the page at that address is the article I approved before the manager drafts the final social copy from it.

In my original run I was editing LinkedIn copy while I was still changing the subject of the article. Next time, I'd like to spend those two rounds of feedback on the article itself.
