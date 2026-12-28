// Hindley–Milner in small: reads one parenthesised expression and records every step of
// inferring its type. Written for this page to show the idea; the compiler's own is in C.

/// Reading

export const read = (text) => {
  const tokens = [...text.matchAll(/\s+|[()[\]]|"[^"]*"?|[^\s()[\]"]+/g)].filter(([t]) => t.trim()).map(({ 0: t, index }) => ({ t, from: index, to: index + t.length }));
  let i = 0;
  const fail = (message, at) => { throw Object.assign(new Error(message), { from: at?.from ?? text.length, to: at?.to ?? text.length }); };
  const expect = (t, why) => { const token = tokens[i]; if (token?.t !== t) fail(why, token); i += 1; return token; };
  const name = (token) => (token && /^[a-z][\w?!-]*$/i.test(token.t) && !/^(lambda|with|if)$/.test(token.t) ? token.t : fail('A name belongs here.', token));
  const expression = () => {
    const token = tokens[i];
    if (!token) fail('Something is missing at the end.');
    i += 1;
    if (token.t !== '(') {
      if (/^[)[\]]$/.test(token.t)) fail(`Nothing opens this ${token.t}`, token);
      const { from, to, t } = token;
      if (/^\d+$/.test(t)) return { kind: 'literal', show: t, type: 'Int', from, to };
      if (t[0] === '"') return t.length > 1 && t.endsWith('"') ? { kind: 'literal', show: t, type: 'String', from, to } : fail('This text never ends.', token);
      if (t === 'True' || t === 'False') return { kind: 'literal', show: t, type: 'Bool', from, to };
      return { kind: 'name', show: t, name: t, from, to };
    }
    const head = tokens[i]?.t;
    let node;
    if (head === 'lambda') {
      i += 1;
      expect('(', 'The arguments go in parentheses: (lambda (x) …)');
      const names = [];
      while (tokens[i] && tokens[i].t !== ')') { names.push(name(tokens[i])); i += 1; }
      if (!names.length) fail('A function needs an argument.', tokens[i]);
      expect(')', 'The arguments never end.');
      const body = expression();
      node = { kind: 'lambda', show: `λ ${names.join(' ')}`, names, parts: [body] };
    } else if (head === 'with') {
      i += 1;
      expect('[', 'A name and its value go in brackets: (with [x 1] …)');
      const bound = name(tokens[i]); i += 1;
      const value = expression();
      expect(']', 'The binding never ends.');
      node = { kind: 'with', show: `with ${bound}`, name: bound, parts: [value, expression()] };
    } else if (head === 'if') {
      i += 1;
      node = { kind: 'if', show: 'if', parts: [expression(), expression(), expression()] };
    } else {
      const parts = [];
      while (tokens[i] && tokens[i].t !== ')') parts.push(expression());
      if (!parts.length) fail('There is nothing in here to call.', token);
      if (parts.length === 1) { const end = expect(')', 'A parenthesis is still open.'); return { ...parts[0], from: token.from, to: end.to }; }
      node = { kind: 'call', show: 'apply', parts };
    }
    const end = expect(')', 'A parenthesis is still open.');
    return { ...node, from: token.from, to: end.to };
  };
  const tree = expression();
  if (tokens[i]) fail('One expression at a time.', tokens[i]);
  return tree;
};

/// Types: { name, args } or a variable { id, is }

const con = (name, ...args) => ({ name, args });
const arrow = (from, to) => con('->', from, to);
const find = (type) => { while (type.is) type = type.is; return type; };
const within = (variable, type) => { type = find(type); return type === variable || !!type.args?.some((arg) => within(variable, arg)); };
export const print = (type, names, inner = false) => {
  type = find(type);
  if (!type.name) { if (!names.has(type)) names.set(type, String.fromCharCode(97 + names.size % 26) + (names.size > 25 ? Math.floor(names.size / 26) : '')); return names.get(type); }
  if (type.name !== '->') return type.args.length ? `${type.name} ${type.args.map((arg) => print(arg, names, true)).join(' ')}` : type.name;
  const text = `${print(type.args[0], names, true)} -> ${print(type.args[1], names)}`;
  return inner ? `(${text})` : text;
};

const Int = con('Int'), Bool = con('Bool'), Text = con('String');
const number = () => arrow(Int, arrow(Int, Int)), test = () => arrow(Int, arrow(Int, Bool));
const KNOWN = { '+': number, '-': number, '*': number, '<': test, '>': test, not: () => arrow(Bool, Bool), 'eq?': (fresh) => { const a = fresh(); return arrow(a, arrow(a, Bool)); }, length: () => arrow(Text, Int), show: (fresh) => arrow(fresh(), Text) };

export const infer = (tree) => {
  const nodes = [], steps = [], types = new Map(), names = new Map();
  (function walk(node, parent) { node.id = nodes.length; node.parent = parent; nodes.push(node); node.parts?.forEach((part) => walk(part, node.id)); })(tree, null);
  let error = null;
  const fresh = () => ({ is: null });
  const say = (text, ...at) => steps.push({ text, at: at.map(({ id }) => id), types: nodes.map((node) => (types.has(node) ? print(types.get(node), names) : '')) });
  const shown = (type) => print(type, names);
  const clash = (text, ...at) => { error = text; say(text, ...at); throw new Error('clash'); };
  const unify = (a, b, why) => {
    a = find(a); b = find(b);
    if (a === b) return;
    if (!a.name) { if (within(a, b)) clash(`${shown(a)} would have to contain itself, in ${shown(b)}. No finite type does.`, ...why); a.is = b; return; }
    if (!b.name) return unify(b, a, why);
    if (a.name !== b.name || a.args.length !== b.args.length) clash(`${shown(a)} is not ${shown(b)}. This does not run, and one knows before trying.`, ...why);
    a.args.forEach((arg, i) => unify(arg, b.args[i], why));
  };
  // A name bound by `with` may be used at a different type each time.
  const free = (type, found = new Set()) => { type = find(type); if (!type.name) found.add(type); else type.args.forEach((arg) => free(arg, found)); return found; };
  const copy = (type, map) => { type = find(type); if (!type.name) return map.get(type) ?? type; return con(type.name, ...type.args.map((arg) => copy(arg, map))); };

  const go = (node, scope) => {
    const set = (type) => { types.set(node, type); return type; };
    if (node.kind === 'literal') { set(con(node.type)); say(`${node.show} is written out, so its type is known: ${node.type}.`, node); return types.get(node); }
    if (node.kind === 'name') {
      const held = scope[node.name];
      if (held) {
        const many = held.all ? new Map([...held.all].map((v) => [v, fresh()])) : null;
        set(many ? copy(held.type, many) : held.type);
        say(many?.size ? `${node.name} works for any type, so this use gets its own copy: ${shown(types.get(node))}.` : `${node.name} is what was bound above: ${shown(types.get(node))}.`, node);
      } else if (Object.hasOwn(KNOWN, node.name)) { set(KNOWN[node.name](fresh)); say(`${node.name} is known: ${shown(types.get(node))}.`, node); }
      else { set(fresh()); clash(`Nobody has said what ${node.name} is.`, node); }
      return types.get(node);
    }
    if (node.kind === 'lambda') {
      const given = node.names.map(fresh), result = fresh();
      set(given.reduceRight((to, from) => arrow(from, to), result));
      say(`A function. Nothing is known of ${node.names.join(' or ')} yet, so ${node.names.length > 1 ? 'they get letters' : 'it gets a letter'}: ${shown(types.get(node))}.`, node);
      const body = go(node.parts[0], { ...scope, ...Object.fromEntries(node.names.map((name, i) => [name, { type: given[i] }])) });
      unify(result, body, [node, node.parts[0]]);
      say(`What the body gives is what the function gives: ${shown(types.get(node))}.`, node, node.parts[0]);
      return types.get(node);
    }
    if (node.kind === 'with') {
      const value = go(node.parts[0], scope), held = new Set(Object.values(scope).flatMap(({ type, all }) => [...free(type)].filter((v) => !all?.has(v))));
      const all = new Set([...free(value)].filter((v) => !held.has(v)));
      set(go(node.parts[1], { ...scope, [node.name]: { type: value, all } }));
      say(`The whole has the type of its last part: ${shown(types.get(node))}.`, node, node.parts[1]);
      return types.get(node);
    }
    if (node.kind === 'if') {
      const [asked, yes, no] = node.parts;
      unify(go(asked, scope), Bool, [node, asked]);
      say('A condition must be Bool.', node, asked);
      const type = go(yes, scope);
      unify(type, go(no, scope), [yes, no]);
      set(type);
      say(`Both branches must agree: ${shown(type)}.`, node, yes, no);
      return type;
    }
    const [called, ...given] = node.parts;
    let type = go(called, scope);
    set(fresh());
    for (const part of given) {
      const from = go(part, scope), to = fresh(), was = shown(type);
      if (find(type).name && find(type).name !== '->') clash(`${was} is not a function, yet it is given something.`, node, called);
      unify(type, arrow(from, to), [called, part]);
      say(`${called.show === 'apply' || called.kind === 'lambda' ? 'It' : called.show} is given ${part.show === 'apply' ? 'a result' : part.show}, so its argument is ${shown(from)}, and what comes back is ${shown(to)}.`, called, part, node);
      type = to;
    }
    find(types.get(node)).is = type;
    return type;
  };
  try {
    const type = go(tree, {});
    steps.push({ text: free(type).size ? `Settled. The letters left over may be anything: it works for every type.` : 'Settled, and nobody wrote a type.', at: [0], types: ((tidy) => nodes.map((node) => print(types.get(node), tidy)))(new Map()) });
    return { nodes, steps, type: print(type, new Map()), error };
  } catch (fault) {
    if (fault.message !== 'clash') throw fault;
    return { nodes, steps, type: null, error };
  }
};
