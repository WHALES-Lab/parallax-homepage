# Parallax project page

[Project homepage](https://whales-lab.github.io/parallax-homepage/) · [Paper](https://arxiv.org/abs/2612.33706)

Open `index.html` directly, or serve the directory as a static site. It works
under a subpath without a build step, API key, or external font service.

- `index.html` contains the research summary, study results and visible citation.
- `page.js` handles navigation, the four-step walkthrough, the reading example,
  and copying BibTeX. Select a step or use arrow keys to move through the loop.
- `network.js` draws the cover, walkthrough and demo. `assets/harvard.js` contains the
  selected nodes, links and full-network neighborhood counts.
- `terminal.js` handles the in-browser CLI. Use `/help` in either example to
  see its available commands. Up and down recall commands in that tab.
  The demo never executes shell commands or sends prompts to a server.
- `style.css` and `motion.css` contain the layouts and reduced-motion behavior.
- Keep `parallax.bib` and the BibTeX block in `index.html` in sync.
- GitHub Pages publishes the root of `main`. Keep assets relative to the
  project path and retain `.nojekyll` for plain static hosting.

## Data

The network comes from the Harvard science–technology overview distributed
with Parallax. It links OpenAlex research topics and Cooperative Patent
Classification groups. The graph has 4,397 nodes and 23,883 input edges.
The illustration samples 1,722 nodes and a subset of links to keep the page
light. Community layout and colors are specific to the page. Counts use
distinct neighbors in the full, undirected graph, excluding self-links.
The reading example pairs excerpts from the authors' paper with editorial
summaries. These are browser examples, not live Gephi, Zotero or model sessions.

[Paper](https://arxiv.org/abs/2612.33706) · [DOI](https://doi.org/10.1145/3856830.3875688)

## Assets

The Parallax wordmark and icon reproduce the logo from Figure 1 of the paper.

Inter and Inter Tight are distributed under the SIL Open Font License.
The inline icons come from Lucide. Their notices are included in `assets/`.
