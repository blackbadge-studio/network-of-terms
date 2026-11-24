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
  const page = readFileSync(
    join(mercurius, 'static', 'graphiql.html'),
    'utf-8',
  ).replace(
    '<script src="./graphiql/config.js">',
    `<script>${scriptsInOrder}</script>\n  <script src="./graphiql/config.js">`,
  );
  return addFeedbackWidget(page, key, script);
}

/**
 * Mercurius’s GraphiQL loads React, ReactDOM and GraphiQL as script elements added at the same
 * time, which run in whichever order they arrive: when ReactDOM comes before React, the page stays
 * blank. Scripts added with async off run in the order they were added.
 */
const scriptsInOrder = `
(function () {
  var create = document.createElement.bind(document);
  document.createElement = function (tag, options) {
    var element = create(tag, options);
    if (String(tag).toLowerCase() === 'script') element.async = false;
    return element;
  };
})();`;

/**
 * The widget’s acceptance tab asks the page to try a test: here that means putting the test’s
 * query in the GraphiQL editor and running it. GraphiQL 3 keeps its editor in CodeMirror 5, whose
 * instance hangs on the editor’s element.
 */
const tryInGraphiql = `
window.addEventListener('bbs-feedback:try', function (event) {
  var query = event.detail && event.detail.query;
  var editor = document.querySelector('.graphiql-query-editor .CodeMirror');
  if (!query || !editor || !editor.CodeMirror) return;
  event.preventDefault();
  editor.CodeMirror.setValue(query);
  setTimeout(function () {
    var run = document.querySelector('.graphiql-execute-button');
    if (run) run.click();
  }, 50);
});`;

/**
 * Adds the widget’s script at the end of a page. The widget reads its settings from the attributes
 * of its own script element and mounts a floating button on the body; it only accepts feedback
 * from origins registered on the project behind `key`. data-tests="api" gives it the acceptance
 * tests of the API (packages/graphql/scenarios/acceptance.json, group api).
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
    ' data-label="Feedback" data-theme="light" data-icon="bbs" data-accent="#009690" data-tests="api"></script>';

  return page.replace(
    '</body>',
    `  <script>${tryInGraphiql}</script>\n  ${tag}\n</body>`,
  );
}
