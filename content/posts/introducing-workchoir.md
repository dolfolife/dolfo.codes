---
{
  "id": "workchoir-origin",
  "slug": "introducing-workchoir",
  "topics": [
    "building",
    "orchestration"
  ],
  "version": 1,
  "language": "en",
  "author": "dolfo",
  "type": "article",
  "group": "building",
  "markdownApproved": true,
  "projects": [
    "workchoir"
  ],
  "status": "published",
  "visibility": "public",
  "title": "Why I built WorkChoir",
  "publishedAt": "2026-12-19",
  "summary": "A missing article taught me to track what happens after an agent finishes. A stale homepage taught me to let people start with a question.",
  "tags": [
    "AI",
    "open source",
    "platform engineering",
    "workflows"
  ],
  "related": [
    "docker-sandboxes"
  ]
}
---

I used to work on integrations that took ten stages to complete. Engineering owned stages four through six.

We could ship our part and still have a contract waiting for a signature and a license that needed updating. If you looked at the board, the card was in *Doing*. Look again a couple of weeks later and it was still in *Doing*, with a different name on it.

I wanted to know which part was done, who had the next decision and what they were waiting for. I could usually find out by asking a few people.

Then I started giving some of the work to agents. Who do you ask when the agent finished its session yesterday?

## A post nobody was writing

In [an earlier post](/posts/building-my-personal-agentic-platform-with-docker-sandboxes/) I wrote about reviewing LinkedIn drafts and leaving a comment with the topic I wanted to write about. I accepted the work. The run ended. There was no assignment to write the article.

I had managed to reproduce a coordination problem from a company with several teams on a personal project with one person. Me.

That’s why I’ve put [WorkChoir on GitHub](https://github.com/WorkChoir/workchoir) under the Apache 2.0 license. It’s the project I called YAAP in that post. **WorkChoir keeps a record of what people and agents are trying to finish, who gets to decide and what evidence they have so far.** Home Lab is the application I use on top of it.

Here’s how I want a single article to move through Home Lab.

![I select one topic. The developer prepares a change and waits for review. Once the public page is verified, the social manager prepares X and LinkedIn drafts for my review. Posting needs a separate decision.](/images/workchoir/article.svg)

Say I get three interesting ideas on Monday. I want to keep all three, and I have time to write one. Choosing one opens a **Case**. That gives the article a history of its own. I can come back to the other two ideas next month without finding two stale assignments in somebody’s queue.

Remember that card stuck in *Doing*? Now I can [bring in tickets](https://github.com/WorkChoir/workchoir/blob/v0.3.0/docs/backlog-sync.md) from GitHub Issues, GitHub Projects, Jira Cloud or Markdown in a repository. If one GitHub project says *In progress* and another says *Done*, I see both answers on one card. The sync is read-only. I get to ask why they disagree before anybody changes the ticket.

The Developer can prepare the change. I can review a diff. If the pull request gets merged and the site fails to build, I still owe you an article. The useful check at that point is to open the public URL and find the post I approved.

Once Home Lab verifies the article is live, the social media manager can [prepare drafts for X and LinkedIn](https://workchoir.github.io/workchoir/workflows.html#handoff). The article is published. The Case stays open for my review of both drafts. Home Lab stops there. Posting is up to me.

## My site still shows the old homepage

*December 24, 2026 · What changed in [WorkChoir 0.2.0](https://github.com/WorkChoir/workchoir/releases/tag/v0.2.0) and [0.3.0](https://github.com/WorkChoir/workchoir/releases/tag/v0.3.0)*

While I was moving this site off Hugo, I opened Claude and asked why Vercel was still showing the old homepage.

I’d just built a place to work with agents. Why had I gone somewhere else to ask for help?

In Home Lab, I could pick an agent, describe the steps and tell it what a good result looked like. I knew exactly one of those things. I wanted to see the new homepage.

If I’d asked a developer on my team to look into it, I’d have expected a question back. “Which change were you expecting to see?”

Take the first line of [my homepage](/). “I lead software teams, and I still build.”

If that sentence is missing, I can look up the commit that added it. Does the revision behind `dolfo.codes` include that commit? If it doesn’t, I’d check which deployment the domain points to. If it does, I’d open the HTML we built and search for the sentence. Same complaint, two different places to start.

That’s where **Ask** comes in. I can start with the problem, talk it through with a Domain advisor or a specialist and review the plan we come up with. A Skill like *Investigate* helps separate what I saw from what I think caused it.

To let the Developer [read the Vercel deployment](https://github.com/WorkChoir/workchoir/blob/v0.3.0/docs/team-tools.md#verify-what-vercel-serves), I have to connect the project, grant that Agent access and select the deployment for that message.

I can run the plan once. If the same check would help after the next release, I can save it as a **Workflow**. A check that runs every Monday is an **Automation**. I can make that decision later.

## What happens when I come back tomorrow?

Suppose the fix takes two pull requests. The first changes how we build the site. The second removes the old templates. While the first is in review, I change a paragraph on the homepage and merge it into `main`.

I want the next agent to start with the new build and my paragraph intact.

In the [Developer workflow](https://workchoir.github.io/workchoir/workflows.html#delivery), I review the design and the order of the changes once. Each patch gets its own review. Before the next worker starts, WorkChoir checks the evidence that the approved change merged and makes sure the latest `main` contains that merge. If the evidence is missing, I can see the pull request and why the next change is waiting.

I can bookmark [one work thread](https://workchoir.github.io/workchoir/workflows.html#thread). Its graph shows which changes merged, where a worker got stuck and what needs my attention, even if I’ve revised the plan. That’s what I wanted from a persistent agent. The worker can finish its session. Tomorrow I know where to pick up.

There’s one [lesson I’d keep](https://workchoir.github.io/workchoir/workflows.html#lessons). “When I say the site is stale, ask me for one sentence I expected to see.” If I approve it, the Developer can use it in another Case on this site. The rest of the conversation stays with this one.

And when both pull requests have merged? I still open the homepage and look for the sentence.

## The smallest example I could think of

I went with a library for the [first WorkChoir tutorial](https://workchoir.github.io/workchoir/).

The sign on the door says the library closes at **2 pm** on Saturday. The newsletter says **4 pm**. Which time would you put on the website?

I’d ask the person responsible for Saturday opening hours. And if they said 2 pm, I’d want to check the newsletter again. Otherwise somebody’s going to turn up at 3 with a bag of books.

![Home Lab shows one library Case. Comparing the notices is complete, the owner’s confirmation is in review and verification of both notices is waiting.](/images/workchoir/library.png)

Those three boxes are a **Lifecycle**. They describe what needs to happen for this particular piece of work to be finished. A **Workflow** is one way of getting through part of it. I can ask an agent to compare the two notices, or I can read them myself. Either way, I still need the answer from the person who knows.

That’s the part of building with AI that has surprised me. I can design a useful first version of the process before I pick a model.

## Try it with something you do

With Git, npm and Node.js 22.13 or newer on macOS or Linux, run these commands.

```sh
git clone --branch v0.3.0 https://github.com/WorkChoir/workchoir.git
cd workchoir
npm ci --ignore-scripts
npm run tutorial
```

Open the **local planning sheet** link printed in the terminal. In **Community library → Ask**, you’ll find a conversation about people turning up after closing. Try this reply.

> The sign on the door says 2 pm. The newsletter says 4 pm. I want both to show the hours the owner confirms.

Choose **Send reply → Review plan**. Now imagine both notices already say 2 pm. Where did the visitor see 4 pm? What would you change in the plan?

The [planning exercise](https://workchoir.github.io/workchoir/#conversation) works without Docker, a model or any credentials. It uses a local worksheet. The researcher stays in draft. To see the difference between running once and saving a Workflow, try these two scripted examples in a second terminal from the same directory.

```sh
npm run example:conversation
npm run example:conversation -- --save
```

The first stops for review. The second saves an inactive draft in memory. Neither changes your workspace. The [next step](https://workchoir.github.io/workchoir/#step-3) walks you through building the Lifecycle.

Then change the example. Take one task you did last week and write down the first moment when you had to ask somebody else a question. Give that decision a place in your lifecycle. What would you need to see to move past it?

I’m keeping [Home Lab](https://github.com/WorkChoir/workchoir/tree/main/examples/home-lab) separate from the [platform API](https://github.com/WorkChoir/workchoir/blob/main/docs/platform.md) because I doubt a librarian wants my dashboard. A screen that shows two conflicting notices and a button to request a correction might be the entire application they need.

WorkChoir is early. I run it locally for one owner. Connecting a live agent takes additional setup, and I wouldn’t expose this version to the internet as a shared service.

If you try it, [open an issue](https://github.com/WorkChoir/workchoir/issues/new/choose) with a fictional version of the step you found hardest to describe. I’d especially like to hear what happens after engineering says it’s done.

**AI changed the first question I ask when I build software. Who will know it worked, and what will they need to see?**
