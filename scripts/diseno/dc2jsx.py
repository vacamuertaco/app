"""Convierte el cuerpo de un .dc.html a JSX literal (mismo DOM y estilos)."""
import re, sys, html
from html.parser import HTMLParser

TOK = {}
for line in open(sys.argv[2]).read().split(';'):
    m = re.search(r'(--vm-[a-z0-9-]+):\s*(#[0-9a-fA-F]{3,6})\b', line)
    if m and m.group(2).lower() not in TOK:
        TOK[m.group(2).lower()] = m.group(1)
EMAIL = len(sys.argv) > 3 and sys.argv[3] == 'email'

ATTR = {'class':'className','for':'htmlFor','tabindex':'tabIndex','autocomplete':'autoComplete','inputmode':'inputMode',
 'maxlength':'maxLength','readonly':'readOnly','stroke-width':'strokeWidth','stroke-linecap':'strokeLinecap',
 'stroke-linejoin':'strokeLinejoin','fill-rule':'fillRule','clip-rule':'clipRule','viewbox':'viewBox','colspan':'colSpan',
 'rowspan':'rowSpan','cellpadding':'cellPadding','cellspacing':'cellSpacing','novalidate':'noValidate','onclick':'onClick',
 'onchange':'onChange','onsubmit':'onSubmit','oninput':'onInput','datetime':'dateTime','srcset':'srcSet','enterkeyhint':'enterKeyHint',
 'autofocus':'autoFocus','spellcheck':'spellCheck','minlength':'minLength','stroke-dasharray':'strokeDasharray','bgcolor':'bgColor'}
VOID = {'input','br','img','hr','meta','link','col','source'}

def color(v):
    if EMAIL: return v
    def r(m):
        h = m.group(0).lower()
        if len(h) == 4: h = '#' + ''.join(c*2 for c in h[1:])
        return f'var({TOK[h]})' if h in TOK else m.group(0)
    v = re.sub(r'#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b', r, v)
    v = re.sub(r"'Public Sans',\s*system-ui,\s*sans-serif", 'var(--vm-font-body)', v)
    v = re.sub(r"Archivo,\s*(system-ui,\s*)?sans-serif", 'var(--vm-font-display)', v)
    v = re.sub(r"'IBM Plex Mono',[^;]*?(monospace)", 'var(--vm-font-mono)', v)
    return v

def split_decl(s):
    out, cur, depth = [], '', 0
    for ch in s:
        if ch == '(': depth += 1
        if ch == ')': depth -= 1
        if ch == ';' and depth == 0: out.append(cur); cur = ''
        else: cur += ch
    out.append(cur)
    return [d for d in out if d.strip()]

def camel(k):
    k = k.strip()
    if k.startswith('--'): return f"'{k}'"
    if k.startswith('-webkit-'): k = 'Webkit-' + k[8:]
    return re.sub(r'-([a-z])', lambda m: m.group(1).upper(), k)

def style_obj(s, loop=()):
    parts = {}
    for d in split_decl(s):
        m = re.fullmatch(r'\s*\{\{\s*([\w.]+)\s*\}\}\s*', d)
        if m:
            n = m.group(1); n = n if n.split('.')[0] in loop else 'v.' + n
            parts[f'...css({n})'] = None; continue
        k, _, v = d.partition(':')
        v = color(v.strip()).replace("'", "\\'")
        parts.pop(camel(k), None); parts[camel(k)] = v  # como en CSS, gana la última
    return '{{ ' + ', '.join(k if v is None else f"{k}: '{v}'" for k, v in parts.items()) + ' }}'

def expr(v, loopvars):
    m = re.fullmatch(r'\{\{\s*([\w.]+)\s*\}\}', v.strip())
    if not m: return None
    name = m.group(1)
    if name in ('true', 'false'): return name
    root = name.split('.')[0]
    return name if root in loopvars else f'v.{name}'

class P(HTMLParser):
    def __init__(s):
        super().__init__(convert_charrefs=False); s.o = []; s.stack = []; s.skip = 0; s.loop = []
    def handle_starttag(s, tag, attrs):
        if s.skip: s.skip += (tag not in VOID); return
        a = dict(attrs)
        if 'demo-flag' in (a.get('class') or ''): s.skip = 1; return
        if tag == 'sc-if':
            s.o.append('{' + (expr(a['value'], s.loop) or 'true') + ' && (<>'); s.stack.append('sc-if'); return
        if tag == 'sc-for':
            it = a.get('as', 'it'); s.loop.append(it)
            s.o.append('{(' + expr(a['list'], s.loop[:-1]) + f' ?? []).map(({it}: any, i: number) => (<Fragment key={{i}}>'); s.stack.append('sc-for'); return
        if tag == 'dc-import':
            s.o.append('{/* dc-import ' + str(a) + ' */}'); s.stack.append('dc-import'); return
        st = a.get('style') or ''
        extra = []
        if 'justify-content: space-between' in st: extra.append('vm-sb')
        if 'max-width: 1268px' in st: extra.append('vm-w1268')
        if tag == 'aside' and 'sticky' in st: extra.append('vm-sticky')
        if 'font-size: 34px' in st: extra.append('vm-fs34')
        if 'padding: 20px 32px' in st: extra.append('vm-p2032')
        if 'padding: 28px 32px' in st: extra.append('vm-p2832')
        if extra: a['class'] = ' '.join(filter(None, [a.get('class'), *extra]))
        out = [tag]
        for k, v in a.items():
            if k.startswith('hint-'): continue
            name = ATTR.get(k.lower(), k)
            if v is None: out.append(name); continue
            e = expr(v, s.loop)
            if k == 'style':
                out.append(f'style={{css({e})}}' if e else f'style={style_obj(v, s.loop)}')
            elif e: out.append(f'{name}={{{e}}}')
            elif '{{' in v:
                t = re.sub(r'\{\{\s*([\w.]+)\s*\}\}', lambda m: '${' + (m.group(1) if m.group(1).split('.')[0] in s.loop else 'v.'+m.group(1)) + '}', v)
                out.append(f'{name}={{`{t}`}}')
            else:
                out.append(f'{name}="{color(v) if k in ("fill","stroke") else v}"')
        s.o.append('<' + ' '.join(out) + (' />' if tag in VOID else '>'))
        if tag not in VOID: s.stack.append(tag)
    def handle_startendtag(s, tag, attrs):
        s.handle_starttag(tag, attrs)
        if tag not in VOID and not s.skip: s.handle_endtag(tag)
    def handle_endtag(s, tag):
        if s.skip:
            if tag not in VOID: s.skip -= 1
            return
        if tag in VOID: return
        t = s.stack.pop()
        if t == 'sc-if': s.o.append('</>)}')
        elif t == 'sc-for': s.loop.pop(); s.o.append('</Fragment>))}')
        elif t == 'dc-import': pass
        else: s.o.append(f'</{t}>')
    def handle_data(s, d):
        if s.skip: return
        d = re.sub(r'\s+', ' ', d)
        if not d.strip() and s.stack and s.stack[-1] in ('table','tbody','thead','tfoot','tr','colgroup','select','sc-for','sc-if'):
            return
        if not d.strip() and not s.stack: return
        d = d.replace('{', '\x00').replace('}', '\x01')
        d = re.sub(r'\x00\x00\s*([\w.]+)\s*\x01\x01', lambda m: '{' + (m.group(1) if m.group(1).split('.')[0] in s.loop else 'v.'+m.group(1)) + '}', d)
        d = d.replace('\x00', "{'{'}").replace('\x01', "{'}'}")
        s.o.append(d)
    def handle_entityref(s, n):
        if not s.skip: s.o.append(f'&{n};')
    def handle_charref(s, n):
        if not s.skip: s.o.append(f'&#{n};')
    def handle_comment(s, c):
        if not s.skip: s.o.append('{/* ' + re.sub(r'\\s+',' ',c.strip()).replace('*/', '') + ' */}')

src = open(sys.argv[1], encoding='utf8').read()
body = src[src.find('</helmet>') + 9: src.find('</x-dc>')]
p = P(); p.feed(body)
print(''.join(p.o))
