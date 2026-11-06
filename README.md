# amaris ct

**amaris creative tech** · Exploring Human × Machine

The studio website for amaris ct and the parent home of its projects:

- [Artificially Intelligent](https://amarisct.github.io/Artificially-Intelligent/), a research archive
- [TarotParrot](https://amarisct.github.io/TarotParot/), tarot shuffled by you
- [Dessert Spotter](https://amarisct.github.io/dessertspotter/), find the dessert you're craving
- [The Weekly Planner](https://amarisct.github.io/Weekly-Planner/), a cozy planning room with a live window
- [Behind The Creator](https://amarisct.github.io/Behind-The-Creator/), Jasleen's personal site, written as a letter
- [Pierce County Cleaning Services](https://amarisct.github.io/pierce-county-cleaning-website/), a website made for a local business (it has its own privacy policy and terms)

The name is always written in lowercase: amaris ct, short for amaris creative tech.

Static site. GitHub Pages publishes from `main`, root folder. `privacy.html` and `terms.html` cover every amaris ct project.

## Pages

- `index.html` — the studio homepage
- `worlds.html` — Creative Worlds gallery
- `projects/<id>.html` — a page for each project, opened from the gallery's Expand button (generated; see below)
- `privacy.html`, `terms.html` — shared policies, with a section for each project (update privacy first whenever a site starts handling information in a new way, such as when TarotParrot's AI readings or Dessert Spotter's photos and live Yelp listings are switched on)
- `404.html` — not-found page; uses `/Amaris/` absolute paths because it is served for any missing URL. Its list of projects is generated.
- `data/`, `scripts/build_projects.py`, `assets/projects/` — the gallery, project pages and studio log (see below)

## The gallery (Selected work)

The project cards in `index.html` sit between `<!-- projects:start -->` and `<!-- projects:end -->` and are **generated**. Don't edit them by hand. Edit `data/projects.json`, then run:

```
python3 scripts/build_projects.py
```

- Featured projects come first, then the rest, newest first.
- Each entry can set `title`, `kind`, `started`, `tagline` (shown in quotes), `summary`, `details`, `url`, `link_label`, `image`, `image_still`, `image_alt`, `image_position` and `icon`. Fields you set always win over what GitHub or the project's site says.
- For its project page, an entry can also set `story` (a list of paragraphs), `highlights` (a list of `{"title", "text"}` for "What's inside"), `client` (for client work: the heading of a callout to the local-business offer), `share_image` (a hand-made 1200×630 JPG) and `page` (to use an existing page instead, as Creative Worlds uses `worlds.html`).
- `not_shown` lists repos that stay off the site. To hide a project, move its repo name there. To show an older repo, add an entry for it to `projects`.
- On the page, a script turns the cards into the 3D gallery. Without scripts, they show as a grid.
- **Pictures are covers, not screenshots:** each project shows a designed cover in its own brand (logo, title, tagline, colors and fonts), 1200×750, in `assets/projects/<repo>.webp`. Keep the logo and title inside the middle half of the width, because side cards crop to a tall shape. A moving cover is an animated WebP; give it an `image_still` for visitors who prefer less motion (TarotParrot does).
- The covers for the current projects were made from each project's own fonts, colors and artwork.

## Project pages

Each run of the script also writes:

- `projects/<id>.html` for every project (unless the entry sets `page`): the cover, story, highlights, details, links and the other projects. Don't edit these by hand; they start with a note saying so. A page whose project leaves the gallery is removed.
- `assets/projects/share/<id>-<code>.jpg`: a 1200×630 JPG of the cover for link previews on LinkedIn and elsewhere, which don't read WebP. The code changes when the cover changes, so previews pick up the new picture.
- The list of projects on `404.html`, between `<!-- paths:start -->` and `<!-- paths:end -->`.
- The project pages in `sitemap.xml`, between `<!-- projects:start -->` and `<!-- projects:end -->`.

`project.css` styles the project pages. Expand on a gallery card opens its page, and in browsers that support it the cover grows into the page.

## Websites for local businesses

The first card in Work together (`#local`) offers websites for local businesses, with Pierce County Cleaning Services as the example. Enquiries go to LinkedIn. There are no prices on the site.

## New projects are added automatically

`.github/workflows/add-new-projects.yml` runs every 15 minutes (GitHub skips some scheduled runs when it's busy) and on any change to `data/` or the script. It adds a repo to the gallery and the studio log when it is:

- public, not a fork, not archived, and not empty,
- not already listed in `data/projects.json` (`projects` or `not_shown`),
- and has a **description** or a **live site** (its GitHub "Website" field, or GitHub Pages).

A new project also gets its own page, link-preview picture and a place on the 404 page. The card uses the site's own title, description and share image (`og:image`). Without a share image, the job draws a cover from the project's icon, name, tagline and theme color (`--covers`); it never uses a screenshot. With no site, the card links to GitHub. Pictures go in `assets/projects/<repo>.webp`. Delete one to have it made again, or replace it with a hand-made cover.

`data/repos.json` is what GitHub last reported. The job writes it, so don't edit it.

GitHub pauses scheduled jobs in a repo that has had no activity for 60 days. If that happens, open the repo's **Actions** tab and turn the workflow back on, or push any change.

## Studio log

The log in `index.html` is generated from `data/log.json` (between `<!-- log:start -->` and `<!-- log:end -->`). Add entries there, newest first. `text` may contain links. The six newest show; the rest go under "Earlier entries".

## Things that update in the browser

- **From the archive** shows the newest essays from Artificially Intelligent's `research/published/manifest.json`. The two current essays are also written into the page so it works without scripts; refresh them occasionally.

## Visit counts (off until switched on)

`count.js` is loaded by every studio page, including the project pages, and does nothing until it has a GoatCounter site code. GoatCounter uses no cookies, stores nothing in the browser and doesn't keep IP addresses. Because each LinkedIn post links to a different project page, the page counts show which post brought people in.

To switch it on, in one change:

1. Put the site code (the part before `.goatcounter.com`) in `CODE` in `count.js`.
2. In `privacy.html`, change the first short-version bullet to: "No amaris ct site sets advertising or tracking cookies. The studio site counts visits with GoatCounter, and Behind The Creator keeps an anonymous tally; neither uses cookies or records who you are."
3. Add this section to `privacy.html`, before Artificially Intelligent, and add GoatCounter to "Services that help deliver the sites":

   > **The studio site: visit counts.** The studio site, including its project pages, counts visits with [GoatCounter](https://www.goatcounter.com/). For each page view, GoatCounter records the page, the site you came from, your browser and operating system, your screen width, your language, and your country, worked out from your IP address. It doesn't use cookies or store anything in your browser, and it doesn't keep IP addresses. So that a reload isn't counted twice, it keeps a random ID made from your IP address and browser in memory only, for up to 8 hours. amaris ct sees only totals, such as how many people visited a page and where they came from. GoatCounter doesn't share this information with anyone else. See the [GoatCounter privacy policy](https://www.goatcounter.com/help/privacy).

4. Update the privacy page's effective date and its `lastmod` in `sitemap.xml`.

## Studio soundtrack

The music button in the gallery plays a Spotify **Chill Mix** playlist (`spotify:playlist:37i9dQZF1EVHGWrwldPRtj`, `PLAYLIST` in the gallery script in `index.html`). Spotify refreshes the mix on its own, so the songs rotate. Nothing loads from Spotify until a visitor presses the button. Visitors who aren't signed in to Spotify may hear 30-second previews. To change it, replace the playlist ID, and keep the Spotify note in `privacy.html` accurate.

## The look

- `studio.css` is shared by every page: the silver room behind the site (`.env`), glass windows (`.window`), glass panels (`.glass`, `.smoke`), rounded list groups (`.inset-list`), glass buttons (`.pill`), the floating tab bar (`.tabbar`: on the left at 1100px and wider, at the bottom on smaller screens) and the glass footer.
- `legal.css` adds the page title and reading styles for Privacy, Terms, Creative Worlds and the 404 page. `project.css` styles the project pages.
- Each page starts its body with `<div class="env">` and the same tab bar markup. The 404 page uses `/Amaris/` paths because it can be served at any address.
- Visitors who ask for reduced transparency get solid panels, and reduced motion turns the animations off.

## Contact and brand

- Enquiries go to LinkedIn: https://www.linkedin.com/in/jojomojojo222/
- Favicons (`favicon.ico`, `favicon-32.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`) use the silver "a" from the wordmark. `og-card.jpg` is the 1200×630 link preview.
- `sitemap.xml` lists the indexable pages; update `lastmod` when a page changes.
