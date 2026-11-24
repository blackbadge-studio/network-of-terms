import { readFileSync } from 'fs';
import { createRequire } from 'module';
import { dirname, join } from 'path';

/**
 * The playground page that Mercurius serves, with the feedback widget added to it. The page stays
 * Mercurius’s own: it is read from the package, so an update of GraphiQL comes along.
 */
export function playgroundWithFeedbackWidget(
  key: string,
  script: string,
): string {
  const mercurius = dirname(
    createRequire(import.meta.url).resolve('mercurius/package.json'),
  );
  return addFeedbackWidget(
    readFileSync(join(mercurius, 'static', 'graphiql.html'), 'utf-8'),
    key,
    script,
  );
}

/**
 * Adds the widget’s script at the end of a page. The widget reads its settings from the attributes
 * of its own script element and mounts a floating button on the body; it only accepts feedback
 * from origins registered on the project behind `key`.
 */
export function addFeedbackWidget(
  page: string,
  key: string,
  script: string,
): string {
  const attribute = (value: string) =>
    value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const tag =
    `<script defer src="${attribute(script)}" data-key="${attribute(key)}"` +
    ' data-label="Feedback" data-theme="light" data-icon="bbs" data-accent="#009690"></script>';

  return page.replace('</body>', `  ${tag}\n</body>`);
}
