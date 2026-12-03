import {mkdir, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import type {Plugin} from '@docusaurus/types';

// Match the heading IDs of the old English and German combined pages.
const redirects = [
  {
    from: 'create-rename-move',
    fallback: 'create',
    sections: {
      'creating-files-and-folders': 'create',
      'dateien-und-ordner-erstellen': 'create',
      'rename-files-or-folders': 'rename',
      'dateien-oder-ordner-umbenennen': 'rename',
      'move-files-or-folders': 'move',
      'dateien-oder-ordner-verschieben': 'move',
    },
  },
  {
    from: 'upload-make-available-offline',
    fallback: 'upload',
    sections: {
      'upload-files': 'upload',
      'dateien-hochladen': 'upload',
      'make-files-available-offline': 'make-available-offline',
      'dateien-offline-verfügbar-machen': 'make-available-offline',
      'tap-the-three-dots--next-to-the-file': 'make-available-offline#tap-the-three-dots--next-to-the-file',
      'tippen-sie-auf-die-drei-punkte--neben-der-datei': 'make-available-offline#tippen-sie-auf-die-drei-punkte--neben-der-datei',
      'select-set-as-available-offline': 'make-available-offline#select-set-as-available-offline',
      'wählen-sie-offline-verfügbar-machen': 'make-available-offline#wählen-sie-offline-verfügbar-machen',
      'remove-offline-availability': 'make-available-offline#remove-offline-availability',
      'offline-verfügbarkeit-entfernen': 'make-available-offline#offline-verfügbarkeit-entfernen',
    },
  },
];

export default function androidSectionRedirects(): Plugin {
  return {
    name: 'android-section-redirects',
    async postBuild({baseUrl, outDir, routesPaths}) {
      // The split applies to the latest stable docs and the next version.
      for (const docsPath of ['docs', 'docs/next']) {
        const directory = `${docsPath}/user/android-app/files-and-folders`;
        const route = `${baseUrl}${directory}/`;
        for (const {from, fallback, sections} of redirects) {
          const fallbackUrl = route + fallback;
          const destinations = Object.fromEntries(
            Object.entries(sections).map(([section, target]) => [section, route + target]),
          );
          for (const destination of [fallbackUrl, ...Object.values(destinations)]) {
            const [pathname] = destination.split('#');
            if (!routesPaths.some((path) => path === pathname || path === pathname + '/')) {
              throw new Error(`Missing Android redirect destination: ${pathname}`);
            }
          }

          const outputDirectory = join(outDir, directory, from);
          await mkdir(outputDirectory, {recursive: true});
          await writeFile(join(outputDirectory, 'index.html'), `<!doctype html>
<meta charset="utf-8">
<meta name="robots" content="noindex">
<link rel="canonical" href="${fallbackUrl}">
<script>
  const destinations = ${JSON.stringify(destinations)};
  let section = window.location.hash.slice(1);
  try {
    section = decodeURIComponent(section);
  } catch {
    // Leave malformed fragments unchanged when following the fallback URL.
  }
  const matched = Object.hasOwn(destinations, section);
  const destination = new URL(
    matched ? destinations[section] : ${JSON.stringify(fallbackUrl)},
    window.location.origin,
  );
  destination.search = window.location.search;
  if (!matched) destination.hash = window.location.hash;
  window.location.replace(destination.href);
</script>
<noscript><meta http-equiv="refresh" content="0; url=${fallbackUrl}"></noscript>
<a href="${fallbackUrl}">${fallbackUrl}</a>
`, {flag: 'wx'});
        }
      }
    },
  };
}
