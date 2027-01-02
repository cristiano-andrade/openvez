'use strict';

const { execFileSync } = require('node:child_process');
const { lstatSync, readFileSync } = require('node:fs');

// Preserve a BOM in decoded text so it is reported like an embedded U+FEFF.
const utf8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
const invisible = /[\p{Bidi_Control}\p{Default_Ignorable_Code_Point}\p{Cc}\p{Cf}\p{Z}]/u;

function checkText(bytes) {
  let text;
  try {
    text = utf8.decode(bytes);
  } catch {
    return ['Invalid UTF-8'];
  }

  // Recognized emoji may include joiners, variation selectors and tag characters.
  // Keep their width in code points so later diagnostics still locate the problem.
  const visible = text.replace(/\p{RGI_Emoji}/gv, (emoji) => ' '.repeat([...emoji].length));
  const errors = [];
  for (const [index, line] of visible.split(/\r?\n/).entries()) {
    let column = 0;
    for (const character of line) {
      column++;
      if (character === ' ' || character === '\t' || !invisible.test(character)) continue;
      const code = character.codePointAt(0).toString(16).toUpperCase().padStart(4, '0');
      errors.push(`${index + 1}:${column}: invisible character U+${code}`);
    }
  }
  return errors;
}

if (require.main === module) {
  const paths = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' });
  for (const file of paths.split('\0')) {
    if (!file || /\.(png|ttf|webp)$/i.test(file) || !lstatSync(file).isFile()) continue;
    for (const error of checkText(readFileSync(file))) {
      console.error(`${JSON.stringify(file)}:${error}`);
      process.exitCode = 1;
    }
  }
}

module.exports = { checkText };
