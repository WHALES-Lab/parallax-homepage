# Parallax project page

[Project homepage](https://whales-lab.github.io/parallax-homepage/) · [Paper](https://arxiv.org/abs/2612.33706)

Open `index.html` directly, or serve the directory as a static site. It works
under a subpath without a build step, API key, or external font service.

- `index.html` contains the research summary, study results and visible citation.
- `page.js` steps through Gephi and then Zotero in one scroll sequence.
  Case buttons jump to the start of each workflow. Step buttons and arrow
  keys use the same timeline. It also handles navigation, video chapters
  and copying BibTeX.
- `teaser.js` renders the opening particle animation with Three.js. It pauses
  off screen and uses a static frame if WebGL 2 is unavailable.
- `network.js` draws the graph and its selected neighborhood directly in the
  walkthrough. `assets/harvard.js` contains the selected nodes, links and
  full-network neighborhood counts.
- `style.css` and `motion.css` contain the layouts and reduced-motion behavior.
- Keep `parallax.bib` and the BibTeX block in `index.html` in sync.
- GitHub Pages publishes the root of `main`. Keep assets relative to the
  project path and retain `.nojekyll` for plain static hosting.

Before committing stylesheet or script changes, run `node scripts/version-assets.mjs`
and commit the updated `index.html` alongside the changes. The versioned URLs
keep returning visitors from loading old scripts or styles with new markup.
Use `node scripts/version-assets.mjs --check` to verify without writing.

## Data

The network comes from the Harvard science–technology overview distributed
with Parallax. It links OpenAlex research topics and Cooperative Patent
Classification groups. The graph has 4,397 nodes and 23,883 input edges.
The illustration samples 1,722 nodes and a subset of links to keep the page
light. Community layout and colors are specific to the page. Counts use
distinct neighbors in the full, undirected graph, excluding self-links.
The reading example pairs a passage from Section 7.3.1 of the authors' paper
with an illustrative annotation and review sentence. Both examples run
locally in the browser, not in live Gephi, Zotero or model sessions.

[Paper](https://arxiv.org/abs/2612.33706) · [DOI](https://doi.org/10.1145/3856830.3875688)

## Assets

The Parallax wordmark and icon reproduce the logo from Figure 1 of the paper.
The footer uses the WHALES Lab wordmark, links, and social icons from
[Yifang Wang's homepage](https://wangyifang.top/). `footer.js` draws the
responsive halftone wave and handles copying the contact address.
The video is the complete 1080p web encode of the authors' system demonstration.
Its chapter positions are in seconds in `index.html`.

Three.js r180 is bundled locally (see `assets/three-license.txt`).
Application marks come from Google (Docs), Simple Icons (Zotero and Overleaf)
and the Iconify Logos collection (Figma, Visual Studio Code and GitHub).
These marks identify the tools in the illustrated scenario; the research
system integrates with Zotero and Gephi.

Inter, Inter Tight, and Outfit are distributed under the SIL Open Font License.
The inline icons come from Lucide. Their notices are included in `assets/`.
