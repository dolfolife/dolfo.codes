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
  "summary": "Engineering owned three of ten stages in an integration. A missing blog post reminded me why I wanted a different way to track work with AI agents.",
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

In [my last post](/posts/building-my-personal-agentic-platform-with-docker-sandboxes/) I wrote about reviewing LinkedIn drafts and leaving a comment with the topic I wanted to write about. I accepted the work. The run ended. There was no assignment to write the article.

I had managed to reproduce a coordination problem from a company with several teams on a personal project with one person. Me.

That’s why I’ve put [WorkChoir on GitHub](https://github.com/WorkChoir/workchoir) under the Apache 2.0 license. It’s the project I called YAAP in that post. **WorkChoir keeps a record of what people and agents are trying to finish, who gets to decide and what evidence they have so far.** Home Lab is the application I use on top of it.

Here’s how I want a single article to move through Home Lab.

![I select one topic. The developer prepares a change and waits for review. Once the public page is verified, the social manager prepares X and LinkedIn drafts for my review. Posting needs a separate decision.](/images/workchoir/article.svg)

Say I get three interesting ideas on Monday. I want to keep all three, and I have time to write one. Choosing one opens a **Case**. That gives the article a history of its own. I can come back to the other two ideas next month without finding two stale assignments in somebody’s queue.

The Developer can prepare the change. I can review a diff. If the pull request gets merged and the site fails to build, I still owe you an article. The useful check at that point is to open the public URL and find the post I approved.

Once it’s there, the article is published. I still want the Case open while I read the X and LinkedIn drafts. Saying I’m happy with the copy is a separate decision from letting a tool post under my name.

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
git clone https://github.com/WorkChoir/workchoir.git
cd workchoir
npm ci --ignore-scripts
npm run tutorial
```

Open the local link printed in the terminal. In **Community library → Backlog**, look for the Saturday hours. The [walkthrough](https://workchoir.github.io/workchoir/#step-3) takes you through building the diagram and reviewing the evidence. You can finish the exercise without Docker, a model or any credentials.

Then change the example. Take one task you did last week and write down the first moment when you had to ask somebody else a question. Give that decision a place in your lifecycle. What would you need to see to move past it?

I’m keeping [Home Lab](https://github.com/WorkChoir/workchoir/tree/main/examples/home-lab) separate from the [platform API](https://github.com/WorkChoir/workchoir/blob/main/docs/platform.md) because I doubt a librarian wants my dashboard. A screen that shows two conflicting notices and a button to request a correction might be the entire application they need.

WorkChoir is early. I run it locally for one owner. Connecting a live agent takes additional setup, and I wouldn’t expose this version to the internet as a shared service.

If you try it, [open an issue](https://github.com/WorkChoir/workchoir/issues/new/choose) with a fictional version of the step you found hardest to describe. I’d especially like to hear what happens after engineering says it’s done.

**AI changed the first question I ask when I build software. Who will know it worked, and what will they need to see?**
