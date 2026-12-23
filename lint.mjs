import { HtmlValidate } from 'html-validate';
import { ESLint } from 'eslint';
import stylelint from 'stylelint';

const html = await new HtmlValidate({ rules: {
  'element-permitted-content': 'error', 'element-permitted-parent': 'error', 'element-required-attributes': 'error', 'close-order': 'error',
  'no-dup-attr': 'error', 'no-dup-id': 'error', 'no-unknown-elements': 'error', 'void-content': 'error'
} }).validateFile('index.html');
for (const result of html.results) for (const m of result.messages) console.error(`${result.filePath}:${m.line}:${m.column} ${m.message}`);
const css = await stylelint.lint({ files: ['press.css', 'css/*.css', 'js/*.css'], config: { rules: { 'block-no-empty': true, 'color-no-invalid-hex': true, 'selector-pseudo-class-no-unknown': true, 'unit-no-unknown': true, 'declaration-block-no-duplicate-properties': [true, { ignore: ['consecutive-duplicates-with-different-values'] }] } } });
for (const result of css.results) for (const m of result.warnings) console.error(`${result.source}:${m.line}:${m.column} ${m.text}`);
const lint = new ESLint({ overrideConfigFile: true, overrideConfig: [
  { files: ['**/*.js', '**/*.mjs'], rules: { 'no-duplicate-case': 'error', 'no-dupe-args': 'error', 'no-dupe-keys': 'error', 'no-unreachable': 'error', 'valid-typeof': 'error' } }
] });
const js = await lint.lintFiles(['js/*-v4.js', 'js/*-v5.js', 'js/v4.js', 'js/design-*.mjs', 'sw.js', 'press.js', 'build.mjs', 'lint.mjs', 'playwright.config.mjs', 'tests/e2e/*.mjs']);
const formatter = await lint.loadFormatter('stylish');
const report = formatter.format(js);
if (report) console.error(report);
if (!html.valid || css.errored || js.some(r => r.errorCount)) process.exitCode = 1;
