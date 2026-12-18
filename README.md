# dolfo.codes

Personal blog built with [Hugo](https://gohugo.io/) using the [PaperMod](https://github.com/adityatelange/hugo-PaperMod) theme.

For architecture, task guidance, and safety boundaries, see the [engineering guide](docs/engineering.md). The [AI-readiness assessment](docs/ai-readiness.md) records current validation limits.

## Prerequisites

- [Hugo](https://gohugo.io/installation/) v0.112.4 or later (Extended version recommended)
  - Tested with Hugo v0.151.0+extended
- Git

## Getting Started

### Clone the Repository

This repository uses git submodules for the theme, so make sure to clone with the `--recursive` flag:

```bash
git clone --recursive https://github.com/dolfolife/dolfo.codes.git
cd dolfo.codes
```

If you've already cloned the repository without the `--recursive` flag, initialize the submodules:

```bash
git submodule update --init --recursive
```

Keep the submodule at the commit recorded by the parent repository. Changing its revision is a separate dependency update.

### Running Locally

To start the development server:

```bash
hugo serve
```

The site will be available at `http://localhost:1313`

Hugo will watch for changes and automatically reload the browser.

### Building for Production

To build the static site for production:

```bash
hugo
```

The generated files will be in the `public/` directory.

## Troubleshooting

### Missing theme or layouts

Run `git submodule status`: a leading `-` means the pinned theme is not initialized. Initialize it as described above when network access is permitted. A successful Hugo exit alone does not guarantee a usable site: missing layouts can result in warnings and incomplete output.

For stale local output, build into a fresh temporary directory with `scripts/validate-site.sh`. Avoid deleting `public/`: its generated files are tracked in this repository.

### Validation

Run `scripts/validate-site.sh` with Hugo and the pinned PaperMod submodule installed. It builds to a temporary directory, checks key generated pages, and removes that temporary directory. It does not publish or modify `public/`. Hugo warnings and missing prerequisites should be investigated; the checks are smoke tests, not a substitute for reviewing the rendered site.

## Project Structure

```
.
├── content/           # Markdown content files
│   ├── posts/        # Blog posts
│   └── search.md     # Search page
├── static/           # Static assets (images, etc.)
├── themes/           # Hugo themes (git submodule)
│   └── papermod/     # PaperMod theme
├── public/           # Generated site (tracked)
├── scripts/          # Local validation
├── hugo.yaml         # Hugo configuration
└── CNAME             # Custom domain configuration
```

## Configuration

The site is configured through `hugo.yaml`. Key settings include:

- **Base URL**: `https://dolfo.codes/`
- **Theme**: PaperMod
- **Features**: Search, RSS, code highlighting, reading time, TOC

## Writing Posts

Create a new post:

```bash
hugo new posts/my-new-post.md
```

Posts are stored in `content/posts/` and use markdown format with YAML frontmatter.

## Deployment

The existing GitHub Actions workflows build and deploy to Vercel on pushes to `develop` (preview) and `main` (production). They use Hugo 0.101.0, which differs from the prerequisite above; compatibility needs verification. `CNAME` exists, but does not establish the current hosting arrangement. Deployment requires secrets and is outside local validation. The tracked `public/` directory contains generated output.

## License

Content is © Rodolfo Sanchez. Code is available under the MIT license.

