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
admin/                     Blog Manager (password protected) → /admin
api/                       Vercel functions: posts, admin, image uploads
content/posts.json         Starter posts (used until the first post is saved)
js/video.js                YouTube / Vimeo embed helper
images/scenes/*.svg        Illustrations (land categories, Konkan map, records, sunset banner)
css/style.css, js/main.js, js/blog.js, robots.txt, sitemap.xml
```

Each page has its own title, description, keywords, canonical URL and breadcrumb structured data.
The header and footer are repeated in every page: when changing a menu item, update all pages.
The illustrations are lightweight SVGs; any of them can be swapped for a real photo with the same file usage (keep the alt text).

## Before going live
1. Replace `https://www.yuvarajdesai.com` with the real domain in every `*.html` file, `robots.txt`, `sitemap.xml` and `admin/config.yml` (a project-wide find & replace).
2. Submit `sitemap.xml` in Google Search Console.

## Blog Manager setup on Vercel (one time)
1. Vercel → project → **Storage** → **Create Database** → **Upstash for Redis** (free plan) → connect it to this project.
   This adds `KV_REST_API_URL` and `KV_REST_API_TOKEN` automatically.
2. Vercel → project → **Settings → Environment Variables** → add `ADMIN_PASSWORD` = a strong password.
3. **Deployments → ⋯ → Redeploy**.

## Writing a post or vlog
1. Open `https://<domain>/admin` and enter the password.
2. Click **+ New Post**. Fill in the title (the slug is created automatically), summary, article text,
   cover photo (upload or link) and, for a vlog, a YouTube or Vimeo link.
3. Choose **Published** or **Draft** and click **Save Post**. It is live immediately at
   `/blog/post.html?slug=<slug>`, with no redeploy needed.
4. Edit or delete any post from the **All Posts** list.
