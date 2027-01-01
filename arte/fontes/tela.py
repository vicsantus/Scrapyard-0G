# Base dos desenhos: uma grade de letras, uma letra por pixel, no formato da skill pixel-art (github.com/vicsantus/pixels-for-ai).
# Cada objetoN.py desenha um chassi e as 4 peças dele. Uso: arte/prompts.md. Luz sempre de cima e da esquerda.
import json, math, random
from pathlib import Path
SAIDA = Path(__file__).resolve().parent.parent / "bruto"
CORES = {".": None,
  "A": "#0d1117", "B": "#1b2430", "D": "#2e3c4e", "F": "#4a5d73", "H": "#7890a8", "J": "#aebfce", "W": "#eef5fa",  # tinta e aço
  "C": "#3a1f1a", "E": "#7a3b24", "G": "#c0623a", "O": "#eb9a5a",  # ferrugem
  "e": "#6e4a1a", "y": "#b3802b", "Y": "#ffc93d", "L": "#fff0b0",  # bronze e ouro
  "r": "#6e1a2a", "R": "#c6322f", "I": "#ff6a3a",  # brasa
  "m": "#1f3a2b", "M": "#3f6b38", "n": "#6fa84a", "N": "#c3e46a",  # musgo
  "s": "#173a5c", "S": "#2577b5", "T": "#4cc3f0", "U": "#bdf3ff",  # ciano
  "v": "#3a2a5e", "V": "#7c52c8", "Q": "#cfa6ff",  # violeta
  "k": "#1c665f", "K": "#4fc3a4", "X": "#c9577f",  # turquesa, carne
  "a": "#271c31", "b": "#442d3d", "c": "#6e4b48", "d": "#905e49", "f": "#a77b62", "g": "#c9a17c"}  # terra do pátio
# Materiais: 5 tons, do escuro ao claro.
ACO, CERAMICA, GRAFITE, FERRO, BRONZE, COBRE = "BDFHJ", "FHJWW", "ABDFH", "CEGOO", "CeyYL", "CEGOL"
OBSIDIANA, MUSGO, QUITINA, CARNE, CIANO, VIOLETA, TURQUESA = "AABDF", "mmMnN", "CEyOL", "rrXXO", "sSTUW", "vvVQW", "mkKKU"
REBITE = [".AA.", "AJHA", "AHDA", ".AA."]
TERMINAL = [".AAAAAA.", "AyYYYYeA", "AYLYYyeA", "AYYAAyeA", "AYYAAyeA", "AyyyyyeA", "AeeeeeeA", ".AAAAAA."]
MANCHAS = [["..EE.", "EGGE.", "EGEEE", ".EE.."], ["EE...", "GGEE.", ".EGGE", "..EE."], [".EEE", "EGGE", "EEE."], ["EGE", ".EE"]]

def dentro(*pts):
    """Teste de "está dentro" de um contorno qualquer."""
    lados = list(zip(pts, pts[1:]+pts[:1]))
    def f(x, y):
        a = False
        for (x0, y0), (x1, y1) in lados:
            if (y0 <= y+.5) != (y1 <= y+.5) and x+.5 < x0+(y+.5-y0)*(x1-x0)/(y1-y0): a = not a
        return a
    return f

def cham(x, y, x0, y0, x1, y1, c):
    """Dentro de um retângulo de cantos cortados em `c`."""
    return x0 <= x <= x1 and y0 <= y <= y1 and x-x0+y-y0 >= c and x1-x+y-y0 >= c and x-x0+y1-y >= c and x1-x+y1-y >= c
def oval(x, y, cx, cy, rx, ry): return ((x+.5-cx)/rx)**2 + ((y+.5-cy)/ry)**2 <= 1
def esfera(nx, ny):
    """Luz de 0 a 4 num volume redondo; nx e ny vão de -1 a 1."""
    l = -.5*nx - .6*ny + .62*math.sqrt(max(0, 1-nx*nx-ny*ny))
    return 0 if l < .02 else 1 if l < .32 else 2 if l < .7 else 3 if l < .93 else 4

class Tela:
    def __init__(t, w, h, semente=1): t.w, t.h, t.g, t.rnd = w, h, [["."]*w for _ in range(h)], random.Random(semente)
    def get(t, x, y): return t.g[y][x] if 0 <= x < t.w and 0 <= y < t.h else "."
    def set(t, x, y, c, so=None):
        """`so`: só pinta por cima destas letras."""
        x, y = int(x), int(y)
        if 0 <= x < t.w and 0 <= y < t.h and (so is None or t.g[y][x] in so): t.g[y][x] = c
    def box(t, x0, y0, x1, y1, c, so=None):
        for y in range(y0, y1+1):
            for x in range(x0, x1+1): t.set(x, y, c, so)
    def carimbo(t, x, y, linhas, so=None):
        for j, l in enumerate(linhas):
            for i, c in enumerate(l):
                if c != ".": t.set(x+i, y+j, c, so)
    def linha(t, pts, c, so=None):
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            n = max(abs(x1-x0), abs(y1-y0), 1)
            for i in range(int(n)+1): t.set(round(x0+(x1-x0)*i/n), round(y0+(y1-y0)*i/n), c, so)
    def corpo(t, dentro, rampa, base=2, fino=False):
        """Chapa com contorno e chanfro. Devolve nada; pinta por cima."""
        d, l, m, h, j = rampa
        R = 3 if fino else 4
        viz = [(i, k, math.hypot(i, k)) for k in range(-R, R+1) for i in range(-R, R+1) if i or k]
        for y in range(t.h):
            for x in range(t.w):
                if not dentro(x, y): continue
                nx = ny = 0; perto = 9
                for i, k, q in viz:
                    if q <= R+.3 and not dentro(x+i, y+k): nx += i/q/q; ny += k/q/q; perto = min(perto, q)
                v = -(nx+ny)/(math.hypot(nx, ny) or 1)/1.414
                if perto < 1.01: c = "A"
                elif perto < 2.3: c = j if v > .6 else h if v > .1 else l if v > -.5 else d
                elif perto < 4.05 and not fino: c = h if v > .6 else m if v > .1 else l
                else: c = rampa[base]
                t.set(x, y, c)
    def bola(t, cx, cy, rx, ry, rampa, contorno=True):
        for y in range(int(cy-ry-2), int(cy+ry+3)):
            for x in range(int(cx-rx-2), int(cx+rx+3)):
                if contorno and oval(x, y, cx, cy, rx+1, ry+1): t.set(x, y, "A")
                if oval(x, y, cx, cy, rx, ry): t.set(x, y, rampa[esfera((x+.5-cx)/rx, (y+.5-cy)/ry)])
    def tubo(t, pts, r, rampa, contorno=True, anel=0):
        """Mangueira, veia ou cano por um caminho. `anel`: gomo a cada tantos px."""
        passo, corre = [], 0
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]): passo.append((x0, y0, x1, y1, corre)); corre += math.hypot(x1-x0, y1-y0)
        achados = {}
        x0, x1 = int(min(p[0] for p in pts)-r-2), int(max(p[0] for p in pts)+r+3); y0, y1 = int(min(p[1] for p in pts)-r-2), int(max(p[1] for p in pts)+r+3)
        for y in range(y0, y1):
            for x in range(x0, x1):
                m = None
                for a, b, c, d, s in passo:
                    n = (c-a)**2+(d-b)**2; k = max(0, min(1, ((x+.5-a)*(c-a)+(y+.5-b)*(d-b))/n)) if n else 0
                    dx, dy = x+.5-a-(c-a)*k, y+.5-b-(d-b)*k; q = math.hypot(dx, dy)
                    if m is None or q < m[0]: m = (q, dx, dy, s+math.sqrt(n)*k)
                if m[0] <= r+(1 if contorno else 0): achados[x, y] = m
        for (x, y), m in achados.items():
            if m[0] > r: t.set(x, y, "A")
        for (x, y), (q, dx, dy, s) in achados.items():
            if q <= r:
                i = esfera(dx/r, dy/r)
                if anel and int(s) % anel == 0: i = 0
                t.set(x, y, rampa[i])
    def cilindro(t, x0, y0, x1, y1, rampa, deitado=True):
        """Cano reto: o brilho corre no sentido do comprimento."""
        for y in range(y0, y1+1):
            for x in range(x0, x1+1):
                v = (y-y0+.5)/(y1-y0+1) if deitado else (x-x0+.5)/(x1-x0+1)
                t.set(x, y, rampa[2 if v < .08 else 3 if v < .18 else 4 if v < .27 else 3 if v < .4 else 2 if v < .64 else 1 if v < .86 else 0])
        for x in range(x0, x1+1): t.set(x, y0-1, "A"); t.set(x, y1+1, "A")
        for y in range(y0, y1+1): t.set(x0-1, y, "A"); t.set(x1+1, y, "A")
    def anel(t, cx, cy, r, c, so=None, larg=.55):
        for y in range(int(cy-r-2), int(cy+r+3)):
            for x in range(int(cx-r-2), int(cx+r+3)):
                if abs(math.hypot(x+.5-cx, y+.5-cy)-r) < larg: t.set(x, y, c, so)
    def aro(t, cx, cy, r0, r1, rampa):
        """Anel grosso, com volume."""
        for y in range(int(cy-r1-2), int(cy+r1+3)):
            for x in range(int(cx-r1-2), int(cx+r1+3)):
                dx, dy = x+.5-cx, y+.5-cy; q = math.hypot(dx, dy)
                if r0-1 <= q <= r1+1: t.set(x, y, "A")
                if r0 <= q <= r1:
                    f = (q-(r0+r1)/2)/((r1-r0)/2); t.set(x, y, rampa[esfera(dx/q*f*.95, dy/q*f*.95)])
    # --- pedaços que se repetem
    def rebite(t, x, y): t.carimbo(x, y, REBITE)
    def furo(t, cx, cy, rampa=ACO):
        for y in range(-6, 7):
            for x in range(-6, 7):
                q, l = math.hypot(x+.5, y+.5), -(x+y)
                c = ("A" if l > -3 else "B") if q < 3.2 else (rampa[4] if l > 3 else rampa[3] if l > -2 else rampa[1]) if q < 5.2 else "A" if q < 6.2 else None
                if c: t.set(cx+x, cy+y, c)
    def vao(t, bx, by, w, h, rampa=ACO, fundo="B", rebites=True):
        d, l, m, hi, j = rampa; x0, y0, x1, y1 = bx-5, by-5, bx+w+4, by+h+4
        for a in ((x0+2, y1+1, x1+1, y1+2), (x1+1, y0+2, x1+2, y1+2)):
            for y in range(a[1], a[3]+1):
                for x in range(a[0], a[2]+1):
                    if t.get(x, y) not in ".A": t.set(x, y, "B")
        t.box(x0, y0, x1, y1, "A"); t.box(x0+1, y0+1, x1-1, y1-1, m)
        t.box(x0+1, y0+1, x1-1, y0+1, j); t.box(x0+1, y0+1, x0+1, y1-1, j); t.box(x0+2, y1-1, x1-1, y1-1, l); t.box(x1-1, y0+2, x1-1, y1-1, l)
        t.box(x0+2, y0+2, x1-2, y0+2, hi); t.box(x0+2, y0+2, x0+2, y1-2, hi)
        t.box(bx-1, by-1, bx+w, by+h, "A"); t.box(bx, by, bx+w-1, by+h-1, fundo); t.box(bx, by, bx+w-1, by+3, "A"); t.box(bx, by, bx+2, by+h-1, "A")
        t.box(bx+1, by+h, bx+w, by+h, hi); t.box(bx+w, by+1, bx+w, by+h, m)
        if rebites:
            for x, y in ((x0+1, y0+1), (x1-4, y0+1), (x0+1, y1-4), (x1-4, y1-4)): t.rebite(x, y)
    def emenda(t, x0, y0, x1, y1, escuro="B", claro="H", so="FDH"):
        for y in range(y0, y1+1):
            for x in range(x0, x1+1):
                t.set(x, y, escuro, so)
                if x0 == x1: t.set(x+1, y, claro, so)
                else: t.set(x, y+1, claro, so)
    def faixa(t, x0, y0, x1, y1, claro="Y", sombra="y"):
        t.box(x0-1, y0-1, x1+1, y1+1, "D")
        for y in range(y0, y1+1):
            for x in range(x0, x1+1): t.set(x, y, (claro if y < y1-1 else sombra) if (x+y) % 12 < 6 else "B")
    def respiro(t, x0, y0, n, alt=8):
        for x in range(x0, x0+7*n, 7): t.box(x, y0, x+3, y0+alt, "A"); t.box(x+1, y0+1, x+3, y0+alt, "B"); t.box(x+4, y0+1, x+4, y0+alt, "H"); t.box(x+1, y0+alt+1, x+4, y0+alt+1, "H")
    def ranhuras(t, x0, x1, y0, y1, passo=6, so="F", escuro="B", claro="H"):
        for y in range(y0, y1, passo): t.box(x0, y, x1, y+1, escuro, so); t.box(x0, y+2, x1, y+2, claro, so)
    def solda(t, pts):
        """Cordão de solda pelo caminho, em pixels."""
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            n = int(max(abs(x1-x0), abs(y1-y0)))
            for i in range(n+1):
                x, y, k = round(x0+(x1-x0)*i/n), round(y0+(y1-y0)*i/n), i % 4
                for j, c in enumerate(("DHJH"[k], "HJHF"[k], "FHFD"[k], "B", "A" if k == 3 else "B")): t.set(x, y-2+j, c)
    def chapa(t, x, y, w, h, rampa=FERRO):
        d, l, m, hi, _ = rampa
        t.box(x, y, x+w-1, y+h-1, "A"); t.box(x+1, y+1, x+w-2, y+h-2, m); t.box(x+1, y+1, x+w-2, y+1, hi); t.box(x+1, y+1, x+1, y+h-2, hi); t.box(x+2, y+h-2, x+w-2, y+h-2, l); t.box(x+w-2, y+2, x+w-2, y+h-2, l)
        for i, j in ((3, 3), (w-5, 3), (3, h-5), (w-5, h-5)): t.carimbo(x+i, y+j, ["JH", "HA"])
    def terminal(t, cx, cy): t.carimbo(cx-4, cy-4, TERMINAL)
    def ferrugem(t, pontos, so="FDHJ"):
        for x, y in pontos: t.carimbo(x, y, t.rnd.choice(MANCHAS), so)
    def escorre(t, x, y, n, l=3, cores="GE", so="FDH"):
        for j in range(n):
            q = l if j < n*.35 else max(1, l-1) if j < n*.7 else 1
            for i in range(q): t.set(x+i, y+j, cores[0] if i == 0 and j < n*.4 else cores[1], so)
    def riscos(t, pontos, so="F", claro="H", escuro="D"):
        for x, y, n in pontos:
            for i in range(n): t.set(x+i, y-i//2, claro, so); t.set(x+i, y-i//2+1, escuro, so)
    def recorta(t):
        """Peça solta: 2 px de margem e contorno de 1 px por fora do desenho."""
        g = [l[:] for l in t.g]
        for y in range(t.h):
            for x in range(t.w):
                if not (3 <= x < t.w-3 and 3 <= y < t.h-3): g[y][x] = "."
        t.g = [l[:] for l in g]
        for y in range(2, t.h-2):
            for x in range(2, t.w-2):
                if g[y][x] == "." and any(g[y+j][x+i] != "." for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= x+i < t.w and 0 <= y+j < t.h): t.set(x, y, "A")
    def salva(t, nome):
        linhas = ["".join(l) for l in t.g]; usadas = {c for l in linhas for c in l}
        SAIDA.mkdir(exist_ok=True)
        quadro = ",\n".join("      "+json.dumps(l) for l in linhas)
        (SAIDA / f"{nome}.sprite.json").write_text('{\n  "size": %s,\n  "palette": %s,\n  "frames": [\n    { "ms": 100, "rows": [\n%s\n    ] }\n  ]\n}\n' % (json.dumps([t.w, t.h]), json.dumps({k: v for k, v in CORES.items() if k in usadas}), quadro))
def peca(w, h, semente=1): return Tela(w*32, h*32, semente)
