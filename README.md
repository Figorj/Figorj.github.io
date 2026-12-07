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
| `index.html` | Full-screen chapters, case-study links, education, and the chapter index |
| `projects/` | Four standalone project pages, including publications and the orbit model |
| `css/style.css` | Shared typography, project detail pages and responsive layout |
| `js/chapters.js`, `css/chapters.css` | Scroll-linked illustrations, full-screen scenes, accessible chapter navigation, and the return to the opening |
| `js/orbit.js`, `css/orbit.css` | Interactive two-dimensional orbit fit from the starter |
| `assets/` | Original project illustrations. These are artistic interpretations. |
| `Jose_Maria_Salvador_Resume.pdf` | Replace this file with a newer résumé using the same filename |
| `og.png`, `favicon.svg` | Social preview image and browser icon |

The homepage uses self-hosted Lenis 1.3.17 (MIT) to ease wheel input. On wide screens, scrolling moves the three Work panels across a pinned gallery. Touch uses native scrolling. Smaller screens and reduced-motion mode present the projects vertically. Each chapter has a section ID for direct links. Update the corresponding scene and index entry when adding a project. When changing the public domain or moving to a project site, update the canonical and Open Graph URLs in the five HTML files. Navigation and asset paths are relative.

## Credits

Newsreader by Production Type is distributed under the SIL Open Font License, included in `fonts/LICENSE.txt`. The orbital illustration interprets asteroid 1985 JA. The interactive model fits a planar conic through three points, with the Sun at a focus. The research project used Gauss’s method with astronomical observations.

The imec illustration uses a WebP conversion of [a flower photograph by vultilion](https://www.flickr.com/photos/vultilion/6056698931/), used under [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/). The split view compares the photograph with an illustrative grayscale, tinted, noise-added derivative. The boxes identify connected regions in a color mask of the photograph. The scene is an illustration of computer vision.
