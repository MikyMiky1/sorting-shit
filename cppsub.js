/* ============================================================
   sorting shit · C++ subset interpreter
   A real parser and evaluator for a declared subset of C++.
   It runs the program you wrote, with C++ semantics for what it
   supports, and it REFUSES anything outside that subset with a
   named reason. It never guesses and never half-runs a program.
   ============================================================ */
const CppSub = (function () {
  const REFUSE = (what, detail) => {
    const e = new Error(detail);
    e.unsupported = what;
    return e;
  };

  /* ---------- tokenizer ---------- */
  const KEYWORDS = new Set(['int', 'long', 'double', 'float', 'bool', 'char', 'void', 'string', 'if', 'else', 'while', 'for', 'return', 'break', 'continue', 'true', 'false', 'struct', 'const', 'unsigned', 'cout', 'cin', 'endl', 'std']);

  function tokenize(src) {
    const out = [];
    let i = 0, line = 1;
    const two = ['<<', '>>', '<=', '>=', '==', '!=', '&&', '||', '++', '--', '+=', '-=', '*=', '/=', '::'];
    while (i < src.length) {
      const c = src[i];
      if (c === '\n') { line++; i++; continue; }
      if (/\s/.test(c)) { i++; continue; }
      if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
      if (c === '/' && src[i + 1] === '*') {
        const end = src.indexOf('*/', i + 2);
        if (end < 0) throw REFUSE('syntax', 'unterminated /* comment at line ' + line);
        line += (src.slice(i, end).match(/\n/g) || []).length;
        i = end + 2;
        continue;
      }
      if (c === '#') {
        const rest = src.slice(i, src.indexOf('\n', i) === -1 ? src.length : src.indexOf('\n', i));
        if (/^#\s*include/.test(rest)) { i += rest.length; continue; }
        throw REFUSE('preprocessor', 'the preprocessor is not supported here: "' + rest.trim() + '". Write the program without it.');
      }
      if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1]))) {
        let j = i;
        while (j < src.length && /[0-9.]/.test(src[j])) j++;
        if (/[eE]/.test(src[j] || '')) { j++; if (/[+-]/.test(src[j])) j++; while (/[0-9]/.test(src[j] || '')) j++; }
        const text = src.slice(i, j);
        out.push({ t: 'num', v: Number(text), isFloat: text.includes('.'), line });
        i = j;
        continue;
      }
      if (c === '"' || c === "'") {
        let j = i + 1, s = '';
        while (j < src.length && src[j] !== c) {
          if (src[j] === '\\') {
            const n = src[j + 1];
            s += n === 'n' ? '\n' : n === 't' ? '\t' : n === '\\' ? '\\' : n === '"' ? '"' : n === "'" ? "'" : n;
            j += 2;
          } else { s += src[j]; j++; }
        }
        if (j >= src.length) throw REFUSE('syntax', 'unterminated string at line ' + line);
        out.push({ t: c === '"' ? 'str' : 'chr', v: c === "'" ? s.charCodeAt(0) : s, line });
        i = j + 1;
        continue;
      }
      if (/[A-Za-z_]/.test(c)) {
        let j = i;
        while (j < src.length && /[A-Za-z0-9_]/.test(src[j])) j++;
        const word = src.slice(i, j);
        out.push({ t: KEYWORDS.has(word) ? 'kw' : 'id', v: word, line });
        i = j;
        continue;
      }
      const pair = two.find(p => src.startsWith(p, i));
      if (pair) { out.push({ t: 'op', v: pair, line }); i += 2; continue; }
      if ('+-*/%<>=!&|^~?:;,.()[]{}'.includes(c)) { out.push({ t: 'op', v: c, line }); i++; continue; }
      throw REFUSE('syntax', 'unexpected character "' + c + '" at line ' + line);
    }
    out.push({ t: 'eof', v: null, line });
    return out;
  }

  /* ---------- parser ---------- */
  const TYPES = new Set(['int', 'long', 'double', 'float', 'bool', 'char', 'string', 'void', 'unsigned']);

  function parse(src) {
    const toks = tokenize(src);
    let p = 0;
    const peek = (k = 0) => toks[p + k];
    const at = (t, v) => peek().t === t && (v === undefined || peek().v === v);
    const eat = (t, v) => { if (!at(t, v)) throw REFUSE('syntax', 'expected ' + (v || t) + ' on line ' + peek().line + ' but found "' + peek().v + '"'); return toks[p++]; };
    const maybe = (t, v) => { if (at(t, v)) { p++; return true; } return false; };

    function typeName() {
      if (at('id') && structs[peek().v]) return eat('id').v;
      let name = '';
      while (at('kw') && (TYPES.has(peek().v))) {
        name += (name ? ' ' : '') + eat('kw').v;
        if (name.includes('unsigned') && peek().t === 'kw' && TYPES.has(peek().v)) continue;
        break;
      }
      if (!name) {
        if (at('id') && ['string', 'vector', 'map', 'set', 'queue', 'stack', 'pair', 'list', 'array'].includes(peek().v)) {
          throw REFUSE('stl', 'std::' + peek().v + ' is part of the standard library, which this subset does not run. It needs a real compiler.');
        }
        throw REFUSE('syntax', 'expected a type on line ' + peek().line);
      }
      return name;
    }

    const funcs = {}, structs = {}, globals = [];

    function program() {
      while (!at('eof')) {
        if (at('kw', 'struct')) {
          eat('kw'); const name = eat('id').v;
          eat('op', '{');
          const fields = [];
          while (!at('op', '}')) { const ty = typeName(); const fname = eat('id').v; if (maybe('op', '[')) { eat('num'); eat('op', ']'); } eat('op', ';'); fields.push({ type: ty, name: fname }); }
          eat('op', '}'); maybe('op', ';');
          structs[name] = fields;
          continue;
        }
        if (at('kw', 'class') || (at('id') && peek().v === 'class')) throw REFUSE('classes', 'classes and objects are outside this subset. Use a struct.');
        if ((at('kw') || at('id')) && peek().v === 'template') throw REFUSE('templates', 'templates are outside this subset. Write a function for the type you actually use.');
        const ty = typeName();
        if (at('op', '*') || at('op', '&')) throw REFUSE('pointers', 'pointers and references are outside this subset. Use an array and an index, or pass by value and return the result.');
        const name = eat('id').v;
        if (at('op', '(')) {
          eat('op', '(');
          const params = [];
          if (!at('op', ')')) {
            do {
              if (at('op', '&')) throw REFUSE('references', 'reference parameters (int &x) are outside this subset. Pass by value, or return the result.');
              const ptype = typeName();
              const pname = eat('id').v;
              params.push({ type: ptype, name: pname });
            } while (maybe('op', ','));
          }
          eat('op', ')');
          const body = block();
          funcs[name] = { type: ty, params, body, name };
          continue;
        }
        // global declaration
        const decls = [{ name, type: ty }];
        if (maybe('op', '[')) { const size = eat('num').v; eat('op', ']'); decls[0].size = size; }
        while (maybe('op', ',')) { decls.push({ name: eat('id').v, type: ty }); }
        eat('op', ';');
        decls.forEach(d => globals.push(d));
      }
      return { funcs, structs, globals };
    }

    function block() {
      eat('op', '{');
      const body = [];
      while (!at('op', '}')) {
        if (at('eof')) throw REFUSE('syntax', 'a block is never closed');
        body.push(statement());
      }
      eat('op', '}');
      return { k: 'block', body };
    }

    function statement() {
      if (at('op', '{')) return block();
      if (at('op', ';')) { p++; return { k: 'empty' }; }
      if (at('kw', 'if')) {
        eat('kw'); eat('op', '(');
        const test = expr();
        eat('op', ')');
        const then = statement();
        let other = null;
        if (at('kw', 'else')) { eat('kw'); other = statement(); }
        return { k: 'if', test, then, other };
      }
      if (at('kw', 'while')) {
        eat('kw'); eat('op', '(');
        const test = expr();
        eat('op', ')');
        return { k: 'while', test, body: statement() };
      }
      if (at('kw', 'for')) {
        eat('kw'); eat('op', '(');
        let init = null;
        if (!at('op', ';')) init = statement();
        let test = null;
        if (!at('op', ';')) test = expr();
        eat('op', ';');
        let step = null;
        if (!at('op', ')')) step = expr();
        eat('op', ')');
        return { k: 'for', init, test, step, body: statement() };
      }
      if (at('kw', 'return')) { eat('kw'); const value = at('op', ';') ? null : expr(); eat('op', ';'); return { k: 'return', value }; }
      if (at('kw', 'break')) { eat('kw'); eat('op', ';'); return { k: 'break' }; }
      if (at('kw', 'continue')) { eat('kw'); eat('op', ';'); return { k: 'continue' }; }
      if ((at('kw') && TYPES.has(peek().v)) || (at('id') && structs[peek().v])) {
        const ty = typeName();
        if (at('op', '*') || at('op', '&')) throw REFUSE('pointers', 'pointers and references are outside this subset. Use an array and an index, or pass by value and return the result.');
        const decls = [];
        for (;;) {
          const name = eat('id').v;
          let size = null, init = null;
          if (maybe('op', '[')) { size = eat('num').v; eat('op', ']'); }
          if (maybe('op', '=')) init = expr();
          decls.push({ type: ty, name, size, init });
          if (!maybe('op', ',')) break;
        }
        eat('op', ';');
        return { k: 'decls', decls };
      }
      if (at('kw', 'cout')) {
        eat('kw');
        const parts = [];
        while (maybe('op', '<<')) {
          if (at('kw', 'endl')) { eat('kw'); parts.push({ k: 'endl' }); }
          else parts.push(expr());
        }
        eat('op', ';');
        return { k: 'cout', parts };
      }
      if (at('kw', 'cin')) {
        eat('kw');
        const targets = [];
        while (maybe('op', '>>')) {
          const name = eat('id').v;
          if (maybe('op', '[')) { const idx = expr(); eat('op', ']'); targets.push({ name, idx }); }
          else targets.push({ name, idx: null });
        }
        eat('op', ';');
        return { k: 'cin', targets };
      }
      const e = expr();
      eat('op', ';');
      return { k: 'expr', e };
    }

    function expr() { return assignment(); }
    function assignment() {
      const left = ternary();
      if (at('op', '=') || at('op', '+=') || at('op', '-=') || at('op', '*=') || at('op', '/=')) {
        const op = eat('op').v;
        const right = assignment();
        if (left.k !== 'id' && left.k !== 'index' && left.k !== 'field') throw REFUSE('syntax', 'the left side of an assignment has to be a variable, an array element or a struct field');
        return { k: 'assign', op, target: left, value: right };
      }
      return left;
    }
    function ternary() {
      const cond = logicOr();
      if (maybe('op', '?')) {
        const a = assignment();
        eat('op', ':');
        const b = assignment();
        return { k: 'tern', cond, a, b };
      }
      return cond;
    }
    function logicOr() { let l = logicAnd(); while (at('op', '||')) { eat('op'); l = { k: 'bin', op: '||', l, r: logicAnd() }; } return l; }
    function logicAnd() { let l = equality(); while (at('op', '&&')) { eat('op'); l = { k: 'bin', op: '&&', l, r: equality() }; } return l; }
    function equality() { let l = compare(); while (at('op', '==') || at('op', '!=')) { const op = eat('op').v; l = { k: 'bin', op, l, r: compare() }; } return l; }
    function compare() { let l = additive(); while (at('op', '<') || at('op', '>') || at('op', '<=') || at('op', '>=')) { const op = eat('op').v; l = { k: 'bin', op, l, r: additive() }; } return l; }
    function additive() { let l = term(); while (at('op', '+') || at('op', '-')) { const op = eat('op').v; l = { k: 'bin', op, l, r: term() }; } return l; }
    function term() { let l = unary(); while (at('op', '*') || at('op', '/') || at('op', '%')) { const op = eat('op').v; l = { k: 'bin', op, l, r: unary() }; } return l; }
    function unary() {
      if (at('op', '-')) { eat('op'); return { k: 'un', op: '-', e: unary() }; }
      if (at('op', '!')) { eat('op'); return { k: 'un', op: '!', e: unary() }; }
      if (at('op', '&')) throw REFUSE('pointers', 'taking an address (&x) is outside this subset.');
      if (at('op', '*')) throw REFUSE('pointers', 'dereferencing (*p) is outside this subset.');
      if (at('op', '++') || at('op', '--')) {
        const op = eat('op').v;
        const target = unary();
        if (target.k !== 'id') throw REFUSE('syntax', 'only a plain variable can be incremented here');
        return { k: 'incdec', op, target };
      }
      return postfix();
    }
    function postfix() {
      let e = primary();
      for (;;) {
        if (at('op', '[')) { eat('op'); const idx = expr(); eat('op', ']'); e = { k: 'index', base: e, idx }; continue; }
        if (at('op', '(')) {
          eat('op'); const args = [];
          if (!at('op', ')')) { do { args.push(expr()); } while (maybe('op', ',')); }
          eat('op', ')');
          if (e.k !== 'id') throw REFUSE('syntax', 'only named functions can be called');
          e = { k: 'call', name: e.name, args };
          continue;
        }
        if (at('op', '.')) {
          eat('op');
          const field = eat('id').v;
          if (at('op', '(')) {
            eat('op');
            if (!at('op', ')')) throw REFUSE('methods', 'only .length() and .size() are supported as methods here.');
            eat('op', ')');
            if (field !== 'length' && field !== 'size') throw REFUSE('methods', 'the method .' + field + '() is outside this subset.');
            e = { k: 'len', base: e };
            continue;
          }
          e = { k: 'field', base: e, field };
          continue;
        }
        if (at('op', '++') || at('op', '--')) { const op = eat('op').v; e = { k: 'incdec', op, target: e }; continue; }
        return e;
      }
    }
    function primary() {
      if (at('num')) { const n = eat('num'); return { k: 'num', v: n.v, isFloat: n.isFloat }; }
      if (at('str')) return { k: 'str', v: eat('str').v };
      if (at('chr')) return { k: 'num', v: eat('chr').v };
      if (at('kw', 'true')) { eat('kw'); return { k: 'num', v: 1 }; }
      if (at('kw', 'false')) { eat('kw'); return { k: 'num', v: 0 }; }
      if (at('op', '(')) { eat('op'); const e = expr(); eat('op', ')'); return e; }
      if (at('id')) {
        const name = eat('id').v;
        if (name === 'vector' || name === 'map' || name === 'set') throw REFUSE('stl', 'std::' + name + ' is outside this subset.');
        if (name === 'printf' || name === 'scanf') throw REFUSE('c-io', 'printf and scanf are outside this subset. Use cout and cin.');
        return { k: 'id', name };
      }
      throw REFUSE('syntax', 'unexpected "' + (peek().v == null ? 'end of file' : peek().v) + '" on line ' + peek().line);
    }

    return program();
  }

  /* ---------- evaluator ---------- */
  function run(src, stdinText, limits) {
    limits = limits || {};
    const maxSteps = limits.maxSteps || 40000000;
    let steps = 0;
    const ast = parse(src);
    const out = [];
    const inputQueue = String(stdinText == null ? '' : stdinText).split(/\s+/).filter(s => s.length);
    let inputPos = 0;

    class Return { constructor(v) { this.v = v; } }
    const BREAK = { br: true }, CONT = { ct: true };

    function newScope(parent) { return { vars: new Map(), parent }; }
    function lookup(scope, name) {
      for (let s = scope; s; s = s.parent) if (s.vars.has(name)) return s.vars.get(name);
      throw REFUSE('runtime', 'undefined variable "' + name + '"');
    }
    function declare(scope, name, cell) { scope.vars.set(name, cell); }

    function num(v) { return typeof v === 'boolean' ? (v ? 1 : 0) : v; }
    const un = v => (v && typeof v === 'object' && v.__f !== undefined) ? v.__f : v;
    const isF = v => !!(v && typeof v === 'object' && v.__f !== undefined);
    const wrap = v => ({ __f: v });

    function evalExpr(e, scope) {
      if (++steps > maxSteps) throw REFUSE('timeout', 'the program ran too long');
      switch (e.k) {
        case 'num': return e.isFloat ? wrap(e.v) : e.v;
        case 'str': return e.v;
        case 'id': { const c = lookup(scope, e.name); return c.v; }
        case 'index': {
          const base = evalExpr(e.base, scope);
          const idx = evalExpr(e.idx, scope);
          if (typeof base === 'string') {
            if (idx < 0 || idx >= base.length) throw REFUSE('runtime', 'index ' + idx + ' is outside the string');
            return base.charCodeAt(idx);
          }
          if (!Array.isArray(base)) throw REFUSE('runtime', 'that value is not an array');
          if (idx < 0 || idx >= base.length) throw REFUSE('runtime', 'index ' + idx + ' is outside the array');
          return base[idx];
        }
        case 'len': {
          const v = evalExpr(e.base, scope);
          if (typeof v === 'string') return v.length;
          if (Array.isArray(v)) return v.length;
          throw REFUSE('runtime', '.length is only available on strings and arrays');
        }
        case 'field': {
          const base = evalExpr(e.base, scope);
          if (!base || typeof base !== 'object' || !(e.field in base)) throw REFUSE('runtime', 'no field named "' + e.field + '"');
          return base[e.field];
        }
        case 'assign': {
          const value = evalExpr(e.value, scope);
          if (e.target.k === 'id') {
            const cell = lookup(scope, e.target.name);
            let v = value;
            if (e.op !== '=') {
              const old = cell.v, o = un(old), nv = un(value);
              const fl = isF(old) || isF(value);
              const r = e.op === '+=' ? o + nv : e.op === '-=' ? o - nv : e.op === '*=' ? o * nv : (fl ? o / nv : Math.trunc(o / nv));
              v = fl ? wrap(r) : r;
            }
            cell.v = v;
            return v;
          }
          if (e.target.k === 'index') {
            const base = evalExpr(e.target.base, scope);
            const idx = evalExpr(e.target.idx, scope);
            if (!Array.isArray(base)) throw REFUSE('runtime', 'that value is not an array');
            if (idx < 0 || idx >= base.length) throw REFUSE('runtime', 'index ' + idx + ' is outside the array');
            let v = value;
            if (e.op !== '=') {
              const old = base[idx];
              v = e.op === '+=' ? old + value : e.op === '-=' ? old - value : e.op === '*=' ? old * value : old / value;
            }
            base[idx] = v;
            return v;
          }
          if (e.target.k === 'field') {
            const base = evalExpr(e.target.base, scope);
            if (!base || typeof base !== 'object') throw REFUSE('runtime', 'that value has no fields');
            let v = value;
            if (e.op !== '=') {
              const old = base[e.target.field];
              v = e.op === '+=' ? old + value : e.op === '-=' ? old - value : e.op === '*=' ? old * value : old / value;
            }
            base[e.target.field] = v;
            return v;
          }
          throw REFUSE('syntax', 'cannot assign to that');
        }
        case 'incdec': {
          const t = e.target;
          if (t.k !== 'id') throw REFUSE('syntax', 'write x = x + 1 instead of ++x here');
          const cell = lookup(scope, t.name);
          const f = isF(cell.v);
          cell.v = f ? wrap(un(cell.v) + (e.op === '++' ? 1 : -1)) : un(cell.v) + (e.op === '++' ? 1 : -1);
          return cell.v;
        }
        case 'un': {
          const v = evalExpr(e.e, scope);
          if (e.op === '!') return num(un(v)) ? 0 : 1;
          return isF(v) ? wrap(-un(v)) : -un(v);
        }
        case 'bin': {
          const op = e.op;
          if (op === '&&') return un(evalExpr(e.l, scope)) && un(evalExpr(e.r, scope)) ? 1 : 0;
          if (op === '||') return un(evalExpr(e.l, scope)) || un(evalExpr(e.r, scope)) ? 1 : 0;
          const lv = evalExpr(e.l, scope), rv = evalExpr(e.r, scope);
          const a = un(lv), b = un(rv);
          const fl = isF(lv) || isF(rv);
          switch (op) {
            case '+': return fl ? wrap(a + b) : a + b;
            case '-': return fl ? wrap(a - b) : a - b;
            case '*': return fl ? wrap(a * b) : a * b;
            case '/': {
              if (b === 0) {
                if (fl) return wrap(a / b);
                throw REFUSE('runtime', 'integer division by zero');
              }
              // integer / integer truncates, exactly as in C++; a float on either side does not
              return fl ? wrap(a / b) : Math.trunc(a / b);
            }
            case '%': return a % b;
            case '==': return a === b ? 1 : 0;
            case '!=': return a !== b ? 1 : 0;
            case '<': return a < b ? 1 : 0;
            case '>': return a > b ? 1 : 0;
            case '<=': return a <= b ? 1 : 0;
            case '>=': return a >= b ? 1 : 0;
            default: throw REFUSE('syntax', 'unknown operator ' + op);
          }
        }
        case 'tern': return un(evalExpr(e.cond, scope)) ? evalExpr(e.a, scope) : evalExpr(e.b, scope);
        case 'call': {
          const fn = ast.funcs[e.name];
          if (!fn) {
            const builtin = ['swap', 'min', 'max', 'abs'];
            if (builtin.includes(e.name)) throw REFUSE('stl', e.name + '() is a library function; this subset does not provide it. Write the few lines yourself.');
            throw REFUSE('runtime', 'there is no function called "' + e.name + '"');
          }
          if (e.args.length !== fn.params.length) throw REFUSE('runtime', e.name + ' takes ' + fn.params.length + ' argument(s), given ' + e.args.length);
          const local = newScope(null);
          fn.params.forEach((prm, i) => declare(local, prm.name, { v: evalExpr(e.args[i], scope) }));
          const r = execBlock(fn.body, local);
          if (r instanceof Return) return r.v;
          return 0;
        }
        default: throw REFUSE('syntax', 'cannot evaluate ' + e.k);
      }
    }

    function execBlock(node, scope) {
      for (const st of node.body) {
        const r = exec(st, scope);
        if (r) return r;
      }
      return null;
    }

    function exec(st, scope) {
      if (++steps > maxSteps) throw REFUSE('timeout', 'the program ran too long');
      switch (st.k) {
        case 'empty': return null;
        case 'block': return execBlock(st, newScope(scope));
        case 'decls': {
          for (const d of st.decls) {
            let v;
            if (d.size != null) {
              if (ast.structs && ast.structs[d.type]) {
                v = [];
                for (let i = 0; i < d.size; i++) {
                  const o = {};
                  ast.structs[d.type].forEach(f => { o[f.name] = f.type === 'string' ? '' : 0; });
                  v.push(o);
                }
              } else v = new Array(d.size).fill(0);
            }
            else if (ast.structs && ast.structs[d.type]) {
              v = {};
              ast.structs[d.type].forEach(f => { v[f.name] = f.type === 'string' ? '' : 0; });
            } else v = (d.type === 'bool' ? 0 : d.type === 'string' ? '' : 0);
            if (d.type === 'double' || d.type === 'float') v = wrap(un(v));
            const cell = { v };
            declare(scope, d.name, cell);
            if (d.init) {
              cell.v = evalExpr(d.init, scope);
              if (d.type === 'double' || d.type === 'float') cell.v = wrap(un(cell.v));
            }
          }
          return null;
        }
        case 'expr': evalExpr(st.e, scope); return null;
        case 'cout': {
          let line = '';
          st.parts.forEach(part => {
            if (part.k === 'endl') { line += '\n'; return; }
            const raw = evalExpr(part, scope);
            const v = un(raw);
            line += (isF(raw) || (typeof v === 'number' && !Number.isInteger(v)))
              ? String(Math.round(v * 1e6) / 1e6) : String(v);
          });
          out.push(line);
          return null;
        }
        case 'cin': {
          st.targets.forEach(t => {
            // C++ leaves the variable alone and sets failbit when the input runs
            // out, so the program keeps going rather than dying here
            if (inputPos >= inputQueue.length) return;
            const raw = inputQueue[inputPos++];
            const val = /^-?\d+$/.test(raw) ? Number(raw) : (/^-?\d*\.\d+$/.test(raw) ? Number(raw) : raw);
            if (t.idx == null) {
              const cell = lookup(scope, t.name);
              cell.v = val;
            } else {
              const arr = lookup(scope, t.name).v;
              if (!Array.isArray(arr)) throw REFUSE('runtime', '"' + t.name + '" is not an array, so it cannot be read into by index');
              const i = evalExpr(t.idx, scope);
              if (i < 0 || i >= arr.length) throw REFUSE('runtime', 'index ' + i + ' is outside the array');
              arr[i] = typeof arr[i] === 'string' ? String(val) : Number(val);
            }
          });
          return null;
        }
        case 'if': return evalExpr(st.test, scope) ? exec(st.then, scope) : (st.other ? exec(st.other, scope) : null);
        case 'while': {
          while (evalExpr(st.test, scope)) {
            const r = exec(st.body, scope);
            if (r === BREAK) break;
            if (r && r !== CONT) return r;
            if (++steps > maxSteps) throw REFUSE('timeout', 'the loop ran too long');
          }
          return null;
        }
        case 'for': {
          const local = newScope(scope);
          if (st.init) exec(st.init, local);
          while (!st.test || evalExpr(st.test, local)) {
            const r = exec(st.body, local);
            if (r === BREAK) break;
            if (r && r !== CONT) return r;
            if (st.step) evalExpr(st.step, local);
            if (++steps > maxSteps) throw REFUSE('timeout', 'the loop ran too long');
          }
          return null;
        }
        case 'return': return new Return(st.value ? evalExpr(st.value, scope) : 0);
        case 'break': return BREAK;
        case 'continue': return CONT;
        default: throw REFUSE('syntax', 'cannot run ' + st.k);
      }
    }

    const global = newScope(null);
    ast.globals.forEach(g => declare(global, g.name, { v: g.size != null ? new Array(g.size).fill(0) : 0 }));
    if (!ast.funcs.main) throw REFUSE('runtime', 'there is no main() function');
    const result = execBlock(ast.funcs.main.body, newScope(global));
    return { stdout: out.join(''), steps };
  }

  return { run, parse, tokenize };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = CppSub;
