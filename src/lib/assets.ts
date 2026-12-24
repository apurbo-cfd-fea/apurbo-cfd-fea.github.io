const isRemote = (path: string) => /^(https?:)?\/\//i.test(path);

/**
 * Turns a path from portfolioData.ts into a working URL. Full URLs are returned untouched.
 * Local paths get the site's base path in front, so a file in public/assets/files/ opens on
 * localhost and on GitHub Pages alike. Accepts 'assets/...', '/assets/...' and
 * 'public/assets/...'. Every link and image on the site goes through here.
 *
 * It lives here and not in portfolioData.ts because vite.config.ts also reads that file,
 * and import.meta.env does not exist there.
 */
export function resolveAssetUrl(path: string): string {
  const trimmed = path.trim();
  if (!trimmed || isRemote(trimmed)) return trimmed;
  return import.meta.env.BASE_URL + trimmed.replace(/^\.?\//, '').replace(/^public\//, '');
}

/** Local files the browser cannot display (STEP, ZIP, .wbpz ...) download; the rest open in a tab. */
export function linkProps(path: string) {
  const href = resolveAssetUrl(path);
  const opensInBrowser = isRemote(href) || /\.(pdf|mp4|webm|png|jpe?g|webp|svg)$/i.test(href);
  return opensInBrowser
    ? ({ href, target: '_blank', rel: 'noopener noreferrer' } as const)
    : ({ href, download: '' } as const);
}
