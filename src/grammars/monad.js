// TextMate grammar for Monad, both the parenthesised and the indented notation.
const keywords = 'define|def|let|let\\*|letrec|lambda|if|then|else|cond|when|unless|begin|with|local|case|of|do|until|while|where|in|asm|perform|handle|laws|law|seeded|tests|not|and|or';
const declarations = 'module|import|include|data|class|instance|layout|type|effect|effect-handler|method|infix|infixl|infixr';

export const monad = {
  name: 'monad',
  scopeName: 'source.monad',
  patterns: [{ include: '#all' }],
  repository: {
    all: {
      patterns: [
        { name: 'comment.line.monad', match: '(^\\s*\\|\\s.*$)|(;.*$)' },
        { name: 'string.quoted.monad', begin: '"', end: '"', patterns: [{ name: 'constant.character.escape.monad', match: '\\\\.' }] },
        { name: 'string.header.monad', match: '<[\\w/.]+\\.h>' },
        { name: 'keyword.declaration.monad', match: `(?<![\\w\\-?!.])(${declarations})(?![\\w\\-?!.])` },
        { name: 'keyword.control.monad', match: `(?<![\\w\\-?!.])(${keywords})(?![\\w\\-?!.])` },
        { match: '(%)(r[a-z0-9]+)', name: 'variable.register.monad' },
        { match: '^([a-z][\\w\\-?!]*)(?=\\s+:\\s)', name: 'entity.name.function.monad' },
        { match: '(?<=\\bdefine\\s|\\(define \\(|\\(define |\\blaw )([a-z][\\w\\-?!*]*)', name: 'entity.name.function.monad' },
        { name: 'constant.numeric.monad', match: '(?<![\\w\\-])\\d+(\\.\\d+)?(?![\\w\\-])' },
        { name: 'entity.name.type.monad', match: '(?<![\\w\\-])[A-Z][\\w]*(?![\\w\\-])' },
        { name: 'keyword.operator.monad', match: '→|∷|-[a-z]+->|->|=>|::|:=|(?<=\\s)[:=+*/<>|]+(?=\\s)' },
        { name: 'punctuation.paren.monad', match: '[()\\[\\]]' },
      ],
    },
  },
};

// Monochrome, with one green for what a thing is and one orange for the parentheses.
export const theme = {
  name: 'exhibition',
  type: 'dark',
  colors: { 'editor.background': '#00000000', 'editor.foreground': '#d9d8d2' },
  tokenColors: [
    { scope: 'comment', settings: { foreground: '#8b8d88' } },
    { scope: 'string', settings: { foreground: '#e6c98f' } },
    { scope: 'keyword.declaration', settings: { foreground: '#ffffff', fontStyle: 'bold' } },
    { scope: 'keyword.control', settings: { foreground: '#ffffff', fontStyle: 'bold' } },
    { scope: 'keyword.operator', settings: { foreground: '#9a9c97' } },
    { scope: 'entity.name.function', settings: { foreground: '#f6f5f0' } },
    { scope: 'entity.name.type', settings: { foreground: '#8fd3ae' } },
    { scope: 'constant.numeric', settings: { foreground: '#e6c98f' } },
    { scope: 'variable.register', settings: { foreground: '#8fb9e6' } },
    { scope: 'punctuation.paren', settings: { foreground: '#d9825f' } },
  ],
};
