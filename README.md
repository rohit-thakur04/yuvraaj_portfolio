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
api/                       Vercel function that saves posts/photos to this GitHub repo
content/posts.json         All blog posts (written by the Blog Manager)
images/blog/               Photos uploaded from the Blog Manager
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

## Blog Manager setup on Vercel (one time, no database)
Posts are saved as files in this GitHub repo; every save makes a commit and Vercel redeploys automatically.
1. GitHub → Settings → Developer settings → **Fine-grained personal access tokens** → Generate new token:
   - Repository access: **Only select repositories** → `yuvraaj_portfolio`
   - Permissions → Repository → **Contents: Read and write**
   - Copy the token.
2. Vercel → project → **Settings → Environment Variables**, add:
   - `GITHUB_TOKEN` = the token
   - `ADMIN_PASSWORD` = a strong password for /admin
3. **Deployments → ⋯ → Redeploy**.

Because the Blog Manager commits to the repo, run `git pull` before pushing your own code changes.

## Writing a post or vlog
1. Open `https://<domain>/admin` and enter the password.
2. Click **+ New Post**. Fill in the title (the slug is created automatically), summary, article text,
   cover photo (upload or link) and, for a vlog, a YouTube or Vimeo link.
3. Choose **Published** or **Draft** and click **Save Post**. It appears at
   `/blog/post.html?slug=<slug>` about a minute later (after Vercel's automatic redeploy).
4. Edit or delete any post from the **All Posts** list.
