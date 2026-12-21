import assert from 'node:assert/strict';
import { minifyJs } from '../src/lib/jsMinifier.ts';

function assertParses(code: string, label: string) {
  // Compile without executing to confirm valid JS syntax.
  assert.doesNotThrow(() => new Function(code), `Syntax error after minifying [${label}]:\n${code}`);
}

const tests: Array<{ name: string; run: () => void }> = [
  {
    name: 'preserves double-quoted string containing //',
    run: () => {
      const input = 'const s = "hello // world";';
      const out = minifyJs(input);
      assert.equal(out, 'const s="hello // world";');
      assertParses(out, 'double-quote');
    },
  },
  {
    name: 'preserves single-quoted string containing //',
    run: () => {
      const input = "const s = 'hello // world';";
      const out = minifyJs(input);
      assert.equal(out, "const s='hello // world';");
      assertParses(out, 'single-quote');
    },
  },
  {
    name: 'preserves URL inside string literal',
    run: () => {
      const input = 'const url = "https://example.com/path?a=1&b=2";';
      const out = minifyJs(input);
      assert.equal(out, 'const url="https://example.com/path?a=1&b=2";');
      assertParses(out, 'url-string');
    },
  },
  {
    name: 'preserves escaped quotes and escaped backslashes',
    run: () => {
      const input = 'const a = "say \\"hello // world\\""; const b = \'it\\\'s // ok\'; const c = "trail\\\\"; // remove me';
      const out = minifyJs(input);
      assert.ok(out.includes('"say \\"hello // world\\""'), `Missing escaped double-quote: ${out}`);
      assert.ok(out.includes("'it\\'s // ok'"), `Missing escaped single-quote: ${out}`);
      assert.ok(out.includes('"trail\\\\"'), `Missing escaped backslash: ${out}`);
      assert.ok(!out.includes('remove me'), `Comment not stripped: ${out}`);
      assertParses(out, 'escaped-quotes');
    },
  },
  {
    name: 'preserves template literals containing // and nested expressions',
    run: () => {
      const input = [
        'const name = "QA"; // user name',
        'const msg = `visit https://example.com // note for ${name /* inline */}!`;',
        'const nested = `outer ${`inner // ${name}`}`;',
      ].join('\n');
      const out = minifyJs(input);
      assert.ok(out.includes('`visit https://example.com // note for ${name}!`'), `Template corrupted: ${out}`);
      assert.ok(out.includes('`outer ${`inner // ${name}`}`'), `Nested template corrupted: ${out}`);
      assert.ok(!out.includes('user name'), `Line comment leaked: ${out}`);
      assert.ok(!out.includes('inline'), `Block comment inside template expr leaked: ${out}`);
      assertParses(out, 'template-literals');
    },
  },
  {
    name: 'removes actual // line comments while preserving code across lines',
    run: () => {
      const input = [
        '// top comment',
        'const x = 1; // trailing comment',
        'const y = 2',
        'const z = x + y // ASI comment',
        'console.log(z)',
      ].join('\n');
      const out = minifyJs(input);
      assert.ok(!out.includes('top comment'), `Top comment leaked: ${out}`);
      assert.ok(!out.includes('trailing comment'), `Trailing comment leaked: ${out}`);
      assert.ok(!out.includes('ASI comment'), `ASI comment leaked: ${out}`);
      assert.ok(out.includes('const x=1;'), `Code altered: ${out}`);
      assertParses(out, 'line-comments');
    },
  },
  {
    name: 'removes actual /* ... */ block comments without merging tokens',
    run: () => {
      const input = [
        '/* header block',
        '   spanning lines */',
        'function add(a, b) {',
        '  return/*gap*/a + b;',
        '}',
        'const lit = "/* keep me */";',
      ].join('\n');
      const out = minifyJs(input);
      assert.ok(!out.includes('header block'), `Block comment leaked: ${out}`);
      assert.ok(!out.includes('gap'), `Inline block comment leaked: ${out}`);
      assert.ok(out.includes('return a+b;'), `Tokens merged incorrectly: ${out}`);
      assert.ok(out.includes('"/* keep me */"'), `Block comment inside string stripped: ${out}`);
      assertParses(out, 'block-comments');
    },
  },
  {
    name: 'preserves regex literals containing // and /* */ and handles division',
    run: () => {
      const input = [
        'const re = /https?:\\/\\/[a-z]+/i; // regex',
        'const d = 10 / 2 / 1;',
        'const r2 = /a\\/*b*/;',
      ].join('\n');
      const out = minifyJs(input);
      assert.ok(out.includes('/https?:\\/\\/[a-z]+/i'), `Regex corrupted: ${out}`);
      assert.ok(out.includes('/a\\/*b*/'), `Block-like regex corrupted: ${out}`);
      assert.ok(!out.includes('// regex'), `Trailing comment leaked: ${out}`);
      assert.ok(out.includes('10 / 2 / 1'), `Division altered: ${out}`);
      assertParses(out, 'regex-and-division');
      assert.equal(new Function(`${minifyJs('const s = "hello // world";')} return s;`)(), 'hello // world');
    },
  },
];

let passed = 0;
for (const t of tests) {
  t.run();
  passed++;
  console.log(`PASS | ${t.name}`);
}
console.log(`\n${passed}/${tests.length} JS minifier regression tests passed.`);
