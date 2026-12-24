# Assets guide

The only image this site needs is **`profile.webp`**, and it is already in place. Project, thesis and planned-research cards draw their own live visuals in code, so they need no thumbnails. Everything else here is optional: PDFs, slides, CAD files and links.

Every slot is switched on from one place: `src/data/portfolioData.ts`.
An empty value (`''`) keeps the slot reserved and muted. A filled value turns it on.

## How to activate a slot

1. Put the file in `public/assets/images/` or `public/assets/files/`.
2. In `portfolioData.ts`, write its path **without** `public/`:

   ```ts
   profileImageUrl: 'assets/images/profile.webp',
   attachments: { ...noFiles, report: 'assets/files/power-screw-report.pdf' },
   ```

3. Commit and push. The site redeploys itself.

For a file hosted elsewhere, paste the full URL instead:

```ts
attachments: { ...noFiles, simulation: 'https://drive.google.com/file/d/...' },
```

Rules that matter:

- Names are case-sensitive on GitHub Pages. `Profile.WEBP` is not `profile.webp`, even though it works on Windows.
- Use lowercase and hyphens, no spaces.
- If the photo path is wrong, the empty frame is shown instead of a broken image.
- Set Google Drive links to "Anyone with the link".

## The one image: `public/assets/images/profile.webp`

| File | Ratio | Recommended size | Field in `portfolioData.ts` |
| --- | --- | --- | --- |
| `profile.webp` | 1:1 | 960 × 960 | `profile.profileImageUrl` |

The photo has a transparent background, and the site draws one behind it for each theme (`.portrait-backdrop` in `src/index.css`). To replace it, use a transparent WebP or PNG under about 400 KB. A JPG also works but keeps its own background; match the extension in the path. A photo that is not square is cropped from the centre.

## Live visuals

Each card has an `animationId` that picks its visual from `src/components/motion/projectAnimations/`. They are illustrations of the physics, not results from your simulations. Put contour plots and result images in the report PDF or the presentation.

They follow the dark and light themes. All their colours are in `src/components/motion/canvasTheme.ts`.

## Checklist: the four FEA reports

Use exactly these filenames. Each line is already waiting in `portfolioData.ts` under the project's `attachments`.

| Drop into `public/assets/files/` | Project `id` | Replace `report: ''` with |
| --- | --- | --- |
| `clamped-plate-fea.pdf` | `clamped-plate` | `report: 'assets/files/clamped-plate-fea.pdf'` |
| `cantilever-beam-fea.pdf` | `cantilever-beam` | `report: 'assets/files/cantilever-beam-fea.pdf'` |
| `thin-walled-tube-fea.pdf` | `thin-walled-tube` | `report: 'assets/files/thin-walled-tube-fea.pdf'` |
| `frictional-contact-fea.pdf` | `frictional-contact` | `report: 'assets/files/frictional-contact-fea.pdf'` |

- [ ] The PDF is in `public/assets/files/` and its name matches, in lowercase
- [ ] The `report` value is filled in (only then does the button become a link)
- [ ] The button opens the PDF on localhost
- [ ] Both the PDF and `portfolioData.ts` are committed

Write the path as shown, without a leading `/` or a site address. `resolveAssetUrl()` in `src/lib/assets.ts` adds the right base path on localhost and on GitHub Pages.

## Files: `public/assets/files/`

| File | Field |
| --- | --- |
| `Md-Apurbo-Islam-CV.pdf` | `profile.cvUrl` (switches on both CV buttons) |
| `<project-id>-report.pdf`, or `<project-id>-fea.pdf` for the four FEA reports above | `attachments.report` |
| `<project-id>-cad.step` or `.zip` | `attachments.cad` |
| `<project-id>-case.zip` or `.wbpz` | `attachments.simulation` |
| `<project-id>-presentation.pdf` or `.mp4` | `attachments.presentation` |
| no file, URL only | `attachments.external`, with optional `externalLabel` for the button text |

`<project-id>` is the `id` of the project, for example `power-screw-report.pdf`.

GitHub rejects any single file over 100 MB. Host large ANSYS archives and videos on Google Drive, YouTube or Zenodo and paste the link.

PDFs, images and videos open in a new tab. CAD and simulation files download.

**Your CV becomes public.** Before uploading it, remove your phone number, home address, date of birth and family contacts from the PDF.

## Other switches

| What | Where |
| --- | --- |
| Thesis fibre and matrix names (also shown in its visual) | `thesis` → `fiberA`, `fiberB`, `matrix` |
| Supervisor's profile link | `thesis` → `supervisorProfileUrl` (muted while empty) |
| Link that proves the Top 2% listing | `thesis` → `recognitionUrl` (muted while empty) |
| Hide or show a role | `experience` → `isVisible: false` or `true` |
| Add dates for AUST Robotics Club and RANS Leather | `experience` → `dates` |
| Certificate verification links and IDs | `certifications` → `verifyUrl`, `credentialId` |
| GitHub profile | `contact.github` |
| Numeric results in a project's detail view | `projects` → `results: ['...']` (hidden while empty) |
| Ticker words, labels, footer strip | `ticker` |
| Animation strengths and speeds (magnet, ticker, parallax, entrances) | `src/components/motion/config.ts` |
| Physics effects: cursor, scroll channel, vortex bands, laminate, card heat, thesis and project visuals | `src/components/motion/physicsConfig.ts` |
| Move a planned item to completed | Move its entry from `plannedProjects` to `projects` (keep its `animationId`), then add `discipline`, `category`, `summary`, `highlights`, `results` and `tools` |
