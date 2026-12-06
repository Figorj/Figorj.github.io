# José María Salvador

A static portfolio for GitHub Pages. Open `index.html` to explore the site locally. The artwork, typefaces, scripts, and résumé are included.

## Publish on GitHub Pages

The starter targets the GitHub account `Figorj` and its personal-site repository `Figorj.github.io`.

1. Create or open that repository. On GitHub Free, use a public repository for Pages.
2. Place the extracted site files in the root of the publishing branch, including `index.html`, all subfolders, and the PDF. Preserve unrelated repository files when updating an existing site.
3. In **Settings → Pages**, choose **Deploy from a branch**, select the publishing branch (usually `main`) and **/ (root)**, then save.
4. Check the Pages deployment in **Actions**. The Pages settings show the live address after the first successful deployment.

Later commits to the publishing branch update the site. The bundled PDF is the supplied résumé, including its contact information.

[GitHub’s publishing-source documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Edit the site

| File or directory | Content |
| --- | --- |
| `index.html` | Introduction, featured artwork, project cards, experience and education |
| `projects/` | Four standalone project pages, including publications and the orbit model |
| `css/style.css` | Site typography, color themes, motion and responsive layout |
| `js/portfolio.js` | Featured-project controls and work filters |
| `js/orbit.js`, `css/orbit.css` | Interactive two-dimensional orbit fit from the starter |
| `assets/` | Original project illustrations. These are artistic interpretations. |
| `Jose_Maria_Salvador_Resume.pdf` | Replace this file with a newer résumé using the same filename |
| `og.png`, `favicon.svg` | Social preview image and browser icon |

To feature a different project, update its artwork and card in the homepage, the matching entry in `js/portfolio.js`, and the project page itself. When changing the public domain or moving to a project site, update the canonical and Open Graph URLs in the five HTML files. Navigation and asset paths are relative.

## Credits

Newsreader by Production Type is distributed under the SIL Open Font License, included in `fonts/LICENSE.txt`. The orbital illustration interprets asteroid 1985 JA. The interactive model fits a planar conic through three points, with the Sun at a focus. The research project used Gauss’s method with astronomical observations.
