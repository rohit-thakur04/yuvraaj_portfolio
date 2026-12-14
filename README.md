# Yuvaraj Desai – Portfolio Website

Static site: plain HTML, CSS and JS. No build step.

```
index.html                 Home              → /
about/index.html           About             → /about/
expertise/index.html       Expertise         → /expertise/
due-diligence/index.html   Due Diligence     → /due-diligence/
land-acquisition/index.html Acquisition & CA → /land-acquisition/
regions/index.html         Regions           → /regions/
faq/index.html             FAQ               → /faq/
contact/index.html         Contact           → /contact/
blog/index.html            Blog list         → /blog/
blog/post.html             Single article    → /blog/post.html?slug=<slug>
admin/                     Blog editor (Decap CMS) → /admin
content/posts.json         All blog posts (written by the editor)
images/scenes/*.svg        Illustrations (land categories, Konkan map, records, sunset banner)
images/blog/               Images uploaded from the blog editor
css/style.css, js/main.js, js/blog.js, robots.txt, sitemap.xml
```

Each page has its own title, description, keywords, canonical URL and breadcrumb structured data.
The header and footer are repeated in every page: when changing a menu item, update all pages.
The illustrations are lightweight SVGs; any of them can be swapped for a real photo with the same file usage (keep the alt text).

## Before going live
1. Replace `https://www.yuvarajdesai.com` with the real domain in every `*.html` file, `robots.txt`, `sitemap.xml` and `admin/config.yml` (a project-wide find & replace).
2. Submit `sitemap.xml` in Google Search Console.

## Blog editor setup (one time, free on Netlify)
1. Put this folder in a GitHub repository (branch `main`).
2. On Netlify: **Add new site → Import from Git** → choose the repo. Leave the build command empty and set the publish directory to `/`.
3. Go to **Site configuration → Identity → Enable Identity**.
4. Under Identity, set **Registration → Invite only**, then under **Services** click **Enable Git Gateway**.
5. Under **Identity → Invite users**, invite the client's email address.

## How the client writes a post
1. Open `https://<domain>/admin` and log in.
2. Open **Blog → Blog Posts**, then click **Add Post**.
3. Fill in the Title, Slug (for example `agricultural-land-in-ratnagiri`), Date, Cover Image, Short Summary, SEO Keywords and Article.
4. Click **Publish**. The post goes live at `/blog/post.html?slug=agricultural-land-in-ratnagiri` within about a minute.
5. To hide a post without deleting it, tick **Hide (draft)**.

Note on local preview: all pages and links work by double-clicking `index.html`. Only the blog
articles (the Blog page and the "Latest Land Insights" section on Home) need a web server, because
browsers block reading `content/posts.json` from `file://`. Run `npx serve` (or any web server) in this folder
to preview them; on the real hosting they work automatically.
