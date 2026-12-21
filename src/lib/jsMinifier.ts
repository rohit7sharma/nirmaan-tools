const REGEX_PREV_KEYWORDS = new Set([
  'return',
  'throw',
  'case',
  'default',
  'delete',
  'void',
  'typeof',
  'yield',
  'await',
  'in',
  'instanceof',
  'of',
  'new',
  'else',
  'do',
  'export',
]);

const PUNCT_ALLOWING_REGEX = new Set([
  '(',
  '[',
  '{',
  ',',
  ';',
  ':',
  '=',
  '!',
  '&',
  '|',
  '?',
  '+',
  '-',
  '*',
  '%',
  '^',
  '~',
  '<',
  '>',
]);

const COMPACT_PUNCT = new Set(['{', '}', '(', ')', ';', ',']);

function isIdentPart(ch: string): boolean {
  return /[A-Za-z0-9_$]/.test(ch);
}

function isWhitespace(ch: string): boolean {
  return ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r' || ch === '\f' || ch === '\v';
}

/**
 * Safely strips JavaScript line and block comments and collapses redundant
 * whitespace outside string literals, template literals (including nested
 * `${...}` expressions), and regex literals.
 */
export function minifyJs(source: string): string {
  const len = source.length;
  let i = 0;
  let out = '';

  // Pending whitespace seen outside literals since last emitted code token.
  let pendingSpace = false;
  let pendingNewline = false;

  // Tracks brace nesting depth inside template literal `${ ... }` expressions.
  const templateBraceStack: number[] = [];

  // Last significant token kind/text to disambiguate division `/` vs regex literal `/.../`.
  let lastChar = '';
  let lastWord = '';
  let canStartRegex = true;

  const flushWhitespace = (nextChar: string, isWordStart: boolean) => {
    if (!pendingSpace && !pendingNewline) return;

    const prevIsWord = lastChar !== '' && isIdentPart(lastChar);

    if (pendingNewline && out.length > 0 && lastChar !== ';' && lastChar !== '{' && lastChar !== ',') {
      // Preserve a newline when ASI could be affected (e.g., statements without semicolons or `return`).
      if (nextChar !== '}' && nextChar !== ')' && nextChar !== ';') {
        out += '\n';
        pendingSpace = false;
        pendingNewline = false;
        return;
      }
    }

    if (
      (prevIsWord && isWordStart) ||
      (lastChar === '+' && nextChar === '+') ||
      (lastChar === '-' && nextChar === '-') ||
      (lastChar === '/' && (nextChar === '/' || nextChar === '*'))
    ) {
      out += ' ';
    } else if (
      lastChar !== '' &&
      !COMPACT_PUNCT.has(lastChar) &&
      !COMPACT_PUNCT.has(nextChar) &&
      !['=', ':', '+', '-', '*', '%', '<', '>', '&', '|', '!', '?', '[', ']'].includes(lastChar) &&
      !['=', ':', '+', '-', '*', '%', '<', '>', '&', '|', '!', '?', '[', ']'].includes(nextChar)
    ) {
      out += ' ';
    }

    pendingSpace = false;
    pendingNewline = false;
  };

  const readTemplateText = (): void => {
    while (i < len) {
      const ch = source[i];
      if (ch === '\\' && i + 1 < len) {
        out += ch + source[i + 1];
        i += 2;
        continue;
      }
      if (ch === '`') {
        out += '`';
        i++;
        lastChar = '`';
        lastWord = '';
        canStartRegex = false;
        return;
      }
      if (ch === '$' && source[i + 1] === '{') {
        out += '${';
        i += 2;
        templateBraceStack.push(1);
        lastChar = '{';
        lastWord = '';
        canStartRegex = true;
        return;
      }
      out += ch;
      i++;
    }
  };

  while (i < len) {
    const ch = source[i];
    const next = i + 1 < len ? source[i + 1] : '';

    // 1. Whitespace outside literals
    if (isWhitespace(ch)) {
      if (ch === '\n' || ch === '\r') {
        pendingNewline = true;
      } else {
        pendingSpace = true;
      }
      i++;
      continue;
    }

    // 2. Single-line comment
    if (ch === '/' && next === '/') {
      i += 2;
      while (i < len && source[i] !== '\n' && source[i] !== '\r') {
        i++;
      }
      // Keep newline status so ASI-sensitive lines stay valid.
      if (i < len && (source[i] === '\n' || source[i] === '\r')) {
        pendingNewline = true;
      }
      continue;
    }

    // 3. Block comment
    if (ch === '/' && next === '*') {
      i += 2;
      let sawNewline = false;
      while (i < len && !(source[i] === '*' && source[i + 1] === '/')) {
        if (source[i] === '\n' || source[i] === '\r') sawNewline = true;
        i++;
      }
      if (i + 1 < len) {
        i += 2;
      } else {
        i = len;
      }
      if (sawNewline) pendingNewline = true;
      else pendingSpace = true;
      continue;
    }

    // 4. Double-quoted or single-quoted string literal (preserved verbatim)
    if (ch === '"' || ch === "'") {
      flushWhitespace(ch, false);
      const quote = ch;
      out += quote;
      i++;
      while (i < len) {
        const sc = source[i];
        out += sc;
        i++;
        if (sc === '\\' && i < len) {
          out += source[i];
          i++;
          continue;
        }
        if (sc === quote) {
          break;
        }
      }
      lastChar = quote;
      lastWord = '';
      canStartRegex = false;
      continue;
    }

    // 5. Template literal (preserved verbatim outside `${...}` expressions)
    if (ch === '`') {
      flushWhitespace(ch, false);
      out += '`';
      i++;
      readTemplateText();
      continue;
    }

    // 6. Regex literal (when `/` cannot be division)
    if (ch === '/' && canStartRegex) {
      flushWhitespace(ch, false);
      let regex = '/';
      i++;
      let inCharClass = false;
      while (i < len) {
        const rc = source[i];
        regex += rc;
        i++;
        if (rc === '\\' && i < len) {
          regex += source[i];
          i++;
          continue;
        }
        if (rc === '[') {
          inCharClass = true;
        } else if (rc === ']') {
          inCharClass = false;
        } else if (rc === '/' && !inCharClass) {
          break;
        } else if (rc === '\n' || rc === '\r') {
          break;
        }
      }
      while (i < len && /[a-z]/i.test(source[i])) {
        regex += source[i];
        i++;
      }
      out += regex;
      lastChar = '/';
      lastWord = '';
      canStartRegex = false;
      continue;
    }

    // 7. Identifier / keyword / number word
    if (isIdentPart(ch)) {
      let word = '';
      while (i < len && isIdentPart(source[i])) {
        word += source[i];
        i++;
      }
      flushWhitespace(word[0], true);
      out += word;
      lastChar = word[word.length - 1];
      lastWord = word;
      canStartRegex = REGEX_PREV_KEYWORDS.has(word);
      continue;
    }

    // 8. Braces inside template literal expressions
    if (ch === '{' && templateBraceStack.length > 0) {
      templateBraceStack[templateBraceStack.length - 1]++;
      flushWhitespace(ch, false);
      out += ch;
      i++;
      lastChar = ch;
      lastWord = '';
      canStartRegex = true;
      continue;
    }

    if (ch === '}' && templateBraceStack.length > 0) {
      templateBraceStack[templateBraceStack.length - 1]--;
      flushWhitespace(ch, false);
      out += ch;
      i++;
      if (templateBraceStack[templateBraceStack.length - 1] === 0) {
        templateBraceStack.pop();
        readTemplateText();
        continue;
      }
      lastChar = ch;
      lastWord = '';
      canStartRegex = false;
      continue;
    }

    // 9. Operators & punctuation
    flushWhitespace(ch, false);
    out += ch;
    i++;
    lastChar = ch;
    lastWord = '';
    canStartRegex = PUNCT_ALLOWING_REGEX.has(ch);
  }

  // Silence unused variable lint check in case of strict configs.
  void lastWord;

  return out.trim();
}
