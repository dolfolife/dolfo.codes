# PROTOTYPE, throwaway. Builds every page type from the real content.
# Question: How do the article, project and listing pages look? (issue 61)
# Run from the repository root: python3 prototypes/page-layouts/build.py
import html, json, pathlib, re, shutil, subprocess
from datetime import date

here = pathlib.Path(__file__).parent
root = here.parent.parent
out = here / "www"
shutil.rmtree(out, ignore_errors=True)
out.mkdir()
for name in ("site.css", "proto.js", "proto.css"):
    shutil.copy(here / name, out / name)
shutil.copytree(here / "fonts", out / "fonts")
shutil.copytree(root / "static/images", out / "images")
e = html.escape

LEAD = ["delivery-modes", "hiring", "delegation", "mentoring", "weakness", "cohesion"]
BUILD = ["workchoir-origin", "docker-sandboxes", "tdd"]
FEATURED = ["delivery-modes", "workchoir-origin", "mentoring", "docker-sandboxes"]

def read(path):
    _, front, body = path.read_text().split("---", 2)
    d = json.loads(front)
    d["body"] = body
    d["file"] = f"article-{d['slug']}.html"
    return d

posts = {d["id"]: d for d in map(read, (root / "content/posts").glob("*.md")) if d["id"] in LEAD + BUILD}
urls = {f"/posts/{d['slug']}/": d["file"] for d in posts.values()} | {"/posts/": "writes.html"}

def day(d):
    v = date.fromisoformat(d["publishedAt"][:10])
    return f'<time datetime="{v}">{v:%B} {v.day}, {v.year}</time>'

GITHUB = "https://github.com/dolfolife"
LINKEDIN = "https://www.linkedin.com/in/dolfolife"
MAIL = "mailto:me@dolfo.codes"
ICON = '<button id="theme" type="button" aria-label="Dark mode"><svg viewBox="0 0 24 24" aria-hidden="true"><mask id="m"><rect x="-12" y="-12" width="48" height="48" fill="#fff"/><circle class="bite" cx="17" cy="7" r="8" fill="#000"/></mask><circle class="disc" cx="12" cy="12" r="9" fill="currentColor" mask="url(#m)"/><g class="rays" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 1.5v2M12 20.5v2M1.5 12h2M20.5 12h2M4.6 4.6 6 6M18 18l1.4 1.4M4.6 19.4 6 18M18 6l1.4-1.4"/></g></svg></button>'

def page(file, title, main, section=""):
    nav = "".join(
        f'<a href="{n.lower()}.html" aria-label="Dolfo {n}"{cur(n, section, file)}>{n}</a>'
        for n in ("Writes", "Codes", "About"))
    (out / file).write_text(f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<title>{e(title)}</title><link rel="stylesheet" href="site.css"><link rel="stylesheet" href="proto.css"><script src="proto.js"></script></head>
<body><a class="skip" href="#main">Skip to content</a>
<header><nav class="top" aria-label="Main"><a class="brand" href="index.html">Dolfo</a>{nav}{ICON}</nav></header>
<main id="main" tabindex="-1">{main}</main>
<footer><a href="{MAIL}">Email</a><a href="{GITHUB}">GitHub</a><a href="{LINKEDIN}">LinkedIn</a><a href="search.html">Search</a><a href="https://dolfo.codes/posts/index.xml">RSS</a><a href="https://dolfo.codes/agents/">For Agents</a></footer>
</body></html>""")

def cur(name, section, file):
    if name != section:
        return ""
    return ' aria-current="page"' if file == f"{name.lower()}.html" else ' aria-current="true"'

def item(d, meta=True, mark=False):
    m = f'<p class="meta">{day(d)}{" <strong>Featured</strong>" if mark and d["id"] in FEATURED else ""}</p>' if meta else ""
    return f'<li><h3><a href="{d["file"]}">{e(d["title"])}</a></h3>{m}<p class="sum">{e(d["summary"])}</p></li>'

# Articles
def article(d):
    raw = subprocess.run(["pandoc", "--from=commonmark+pipe_tables+gfm_auto_identifiers", "--to=html", "--no-highlight", "--wrap=none"],
                         input=d["body"], capture_output=True, text=True, check=True).stdout
    raw = re.sub(r"<(/?)h1", r"<\1h2", raw)
    raw = re.sub(r'<p>(<img[^>]*>)</p>', r"<figure>\1</figure>", raw)
    if d["id"] == "tdd":  # The articles ticket removes this image.
        raw = re.sub(r"<figure><img src=\"/absolutes[^>]*></figure>", "", raw)
    raw = raw.replace('src="/images/', 'src="images/')
    raw = raw.replace("<table>", '<div class="scroll" tabindex="0" role="region" aria-label="Table"><table>').replace("</table>", "</table></div>")
    raw = re.sub(r"<pre[^>]*>(.*?)</pre>", r'<div class="code"><pre tabindex="0">\1</pre><button type="button">Copy</button></div>', raw, flags=re.S)
    raw = re.sub(r'href="(/posts/[^"]*)"', lambda m: f'href="{urls.get(m[1], "https://dolfo.codes" + m[1])}"', raw)
    heads = re.findall(r'<h2 id="([^"]*)">(.*?)</h2>', raw, re.S)
    links = "".join(f'<li><a href="#{i}">{re.sub("<[^>]*>", "", t)}</a></li>' for i, t in heads)
    toc = rail = ""
    if len(heads) > 2:
        toc = f'<nav class="toc" aria-label="On this page"><details><summary>On this page</summary><ul>{links}</ul></details></nav>'
        rail = f'<nav class="rail" aria-label="On this page"><p>On this page</p><ul>{links}</ul></nav>'
    minutes = -(-len(d["body"].split()) // 220)
    group = LEAD if d["id"] in LEAD else BUILD
    more = [i for i in d.get("related", []) if i in posts]
    more += [i for i in group if i != d["id"] and i not in more]
    page(d["file"], d["title"] + " · Dolfo", f"""<article class="article title">{rail}<header><a class="tap" href="writes.html">Dolfo Writes</a>
<h1>{e(d["title"])}</h1><p class="lead">{e(d["summary"])}</p><p class="meta">By Dolfo on {day(d)}, <span class="nowrap">{minutes} minute read</span></p></header>{toc}
<div class="prose">{raw}</div></article>
<section class="row close"><h2>Keep reading</h2><ul class="list">{"".join(item(posts[i]) for i in more[:3])}</ul></section>""", "Writes")

for d in posts.values():
    article(d)

# Projects
projects = [
    dict(name="WorkChoir", file="project-workchoir.html", status="Early pre-release", link=("GitHub repository", "https://github.com/WorkChoir/workchoir"),
         sum="WorkChoir keeps a record of what people and agents are trying to finish, who gets to decide and what evidence they have so far.",
         why="I used to work on integrations that took ten stages, and engineering owned three of them. The board said <em>Doing</em> while a contract waited for a signature. Then I gave some of the work to AI agents, and it got even harder to see who had the next decision.",
         now='WorkChoir runs on your own computer, for one person. You define what it takes to finish a piece of work, and it keeps the decisions and the evidence together. You can finish <a href="https://workchoir.github.io/workchoir/">the tutorial</a> without an account or an AI model.',
         next='It’s experimental, and parts of it will still change. If you try it, <a href="https://github.com/WorkChoir/workchoir/issues/new/choose">open an issue</a> and tell me what happens after engineering says it’s done.',
         related=["workchoir-origin", "docker-sandboxes"]),
    dict(name="Monara", file="project-monara.html", status="Private beta", link=("Join the waitlist", "https://dev.monara.live/"),
         sum="Monara helps a group plan a trip together. Everyone sees the same day-by-day plan and can vote on changes.",
         why="Planning a trip with other people gets messy. The plan ends up spread across chats and links, one person does most of the work, and changes get missed.",
         now="Monara is a web app where a group shares one day-by-day plan, in the destination’s local time. When a change is up for discussion, everyone can vote. The trip’s owner decides and says why. It’s free during the beta.",
         next="Adding bookings by email, local weather and tips, and a live review that checks your plan against what’s happening and suggests changes. Nothing changes without your approval.", related=[]),
    dict(name="AI Hub House", file="project-ai-hub-house.html", status="In development", link=None,
         sum="AI Hub House is a team of AI experts that helps a household run its home and its life.",
         why="Running a home is work, and a lot of it falls on one busy person. I want something that takes work off them instead of giving them another list to manage.",
         now="It isn’t open to the public yet. The first expert looks after the kitchen. It suggests dinners from the household’s own recipes and keeps the shopping list and pantry up to date. The expert proposes, an adult decides, and every change can be undone.",
         next="Experts for home upkeep, school and life skills.", related=[]),
]

def project(p):
    link = f'<p><a class="tap strong" href="{p["link"][1]}">{p["link"][0]}</a></p>' if p["link"] else ""
    return f'<li><h3><a href="{p["file"]}">{p["name"]}</a></h3><p class="status">{p["status"]}</p><p class="sum">{p["sum"]}</p>{link}</li>'

for p in projects:
    parts = "".join(f'<section class="row"><h2>{t}</h2><div class="body"><p>{p[k]}</p></div></section>'
                    for t, k in (("Why I’m building it", "why"), ("What it does today", "now"), ("What’s next", "next")))
    button = f'<p class="go"><a class="button" href="{p["link"][1]}">{p["link"][0]}</a></p>' if p["link"] else ""
    related = f'<section class="row close"><h2>Related articles</h2><ul class="list">{"".join(item(posts[i]) for i in p["related"])}</ul></section>' if p["related"] else ""
    page(p["file"], p["name"] + " · Dolfo", f"""<div class="title"><a class="tap" href="codes.html">Dolfo Codes</a><h1 class="name">{p["name"]}</h1>
<p class="status" style="margin:1rem 0">{p["status"]}</p><p class="lead" style="max-width:40ch">{p["sum"]}</p>{button}</div><div class="tight">{parts}{related}</div>""", "Codes")

# Listings
def group(title, ids):
    rows = sorted((posts[i] for i in ids), key=lambda d: d["publishedAt"], reverse=True)
    return f'<section class="row"><h2 class="stick">{title}</h2><ul class="list">{"".join(item(d, mark=True) for d in rows)}</ul></section>'

page("writes.html", "Dolfo Writes", f'<h1 class="name title">Dolfo <b>Writes</b></h1><div class="groups">{group("Leading teams", LEAD)}{group("Building", BUILD)}</div>', "Writes")

def big(p):
    link = f'<p><a class="tap strong" href="{p["link"][1]}">{p["link"][0]}</a></p>' if p["link"] else ""
    return f'<section class="row"><div><h2><a href="{p["file"]}">{p["name"]}</a></h2><p class="status">{p["status"]}</p></div><div class="body"><p>{p["sum"]}</p>{link}</div></section>'

page("codes.html", "Dolfo Codes", f'<h1 class="name title">Dolfo <b>Codes</b></h1>{"".join(map(big, projects))}', "Codes")

contact = f'Email me at <a href="{MAIL}">me@dolfo.codes</a>, or find me on <a href="{GITHUB}">GitHub</a> and <a href="{LINKEDIN}">LinkedIn</a>.'
page("about.html", "Dolfo About", f"""<h1 class="name title">Dolfo <b>About</b></h1>
<p class="lead" style="color:inherit;max-width:32ch;font-size:clamp(1.5rem,2.8vw,2.4rem);line-height:1.25">I’m Rodolfo Sanchez. Call me Dolfo. I’m a software engineering manager, and I still build.</p>
<div class="tight"><section class="row"><h2>How I lead</h2><div class="body"><p>I want a team to know what it’s aiming for and to feel safe saying when something is wrong. Sometimes a teammate needs advice, and sometimes a question helps more. When things break, I look for what to fix, not who to blame.</p></div></section>
<section class="row"><h2>What I build</h2><div class="body"><p>I like to know why something should exist before I work out how. These days I’m building with AI: an open source tool for tracking work between people and agents, a trip planner for groups, and a team of AI experts for the home. They’re all in <a href="codes.html">Dolfo Codes</a>.</p></div></section>
<section class="row"><h2>Before this</h2><div class="body"><p>I led platform engineering teams at VMware and Pivotal, and I was an engineer at Pivotal before I managed there. I also helped maintain Knative, an open source project for running serverless and event-driven applications on Kubernetes.</p><p>Away from the keyboard, I bake bread, run, and look at the ocean whenever I can.</p></div></section></div>
<section class="panel"><h2>Get in touch</h2><p>{contact} If we’re going to work together, <a href="https://github.com/dolfolife/dolfolife/tree/main/user-manual">my user manual</a> explains how I work best.</p></section>
<p class="go"><a class="tap strong" href="writes.html">Read Dolfo Writes</a><a class="tap strong" href="codes.html">Explore Dolfo Codes</a></p>""", "About")

# Search
everything = [(d["title"], d["file"], "Article", d["summary"]) for d in sorted(posts.values(), key=lambda d: d["publishedAt"], reverse=True)]
everything += [(p["name"], p["file"], "Project", p["sum"]) for p in projects]
rows = "".join(f'<li><h3><a href="{f}">{e(t)}</a></h3><p class="meta">{k}</p><p class="sum">{e(s)}</p></li>' for t, f, k, s in everything)
page("search.html", "Search · Dolfo", f"""<h1 class="name title">Search</h1><label class="find">Search articles and projects<input type="search" id="q" autocomplete="off"></label>
<p class="count" role="status">Showing everything</p><ul class="list" id="results">{rows}</ul>""")

# Homepage
page("index.html", "Dolfo · Software engineering manager who still builds", f"""<div class="hero"><h1>I lead software teams, and I still build.</h1>
<p class="lead">I’m Dolfo, a software engineering manager. I write about leading teams and building with AI, including the parts that don’t go to plan.</p>
<p class="go"><a class="button" href="writes.html">Read Dolfo Writes</a><a class="tap" href="codes.html">Explore Dolfo Codes</a><a class="tap" href="#touch">Get in touch</a></p></div>
<div class="pair"><div class="name still" aria-hidden="true">Dolfo</div><div>
<section><h2 class="name verb"><span class="own">Dolfo </span>Writes</h2><div><ul class="list">{"".join(item(posts[i], meta=False) for i in FEATURED)}</ul><a class="tap strong" href="writes.html">All of Dolfo Writes</a></div></section>
<section><h2 class="name verb"><span class="own">Dolfo </span>Codes</h2><div><ul class="list">{"".join(map(project, projects))}</ul><a class="tap strong" href="codes.html">All of Dolfo Codes</a></div></section></div></div>
<section class="panel" id="touch"><h2>Get in touch</h2><p>{contact}</p><p>More about me in <a href="about.html">Dolfo About</a>.</p></section>""")
print(sorted(p.name for p in out.glob("*.html")))
