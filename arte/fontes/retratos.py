# Os 8 clientes do Balcão, com 4 caras cada: 64x64, busto dentro de um visor. A cabeça é uma só; mudam sobrancelhas, olhos e boca.
# Sem argumento grava os 32 em arte/bruto/; com nomes, só esses clientes. Uso: arte/prompts.md.
import sys
from tela import *
CARAS = "bright", "smile", "sigh", "angry"

# --- formas: conjuntos de pixels, para somar, cortar e deslocar
def curva(pts, passos=10):
    """Contorno fechado e liso que passa por todos os pontos."""
    n, out = len(pts), []
    for i in range(n):
        p, a, b, q = pts[i-1], pts[i], pts[(i+1) % n], pts[(i+2) % n]
        for k in range(passos):
            u = k/passos
            out.append(tuple(.5*(2*a[j]+(b[j]-p[j])*u+(2*p[j]-5*a[j]+4*b[j]-q[j])*u*u+(3*a[j]-p[j]-3*b[j]+q[j])*u**3) for j in (0, 1)))
    return out
def poli(pts):
    s = set()
    for y in range(64):
        xs = sorted(x0+(y+.5-y0)*(x1-x0)/(y1-y0) for (x0, y0), (x1, y1) in zip(pts, pts[1:]+pts[:1]) if (y0 <= y+.5) != (y1 <= y+.5))
        for a, b in zip(xs[::2], xs[1::2]): s |= {(x, y) for x in range(max(0, math.ceil(a-.5)), min(64, math.ceil(b-.5)))}
    return s
def liso(*pts): return poli(curva(pts))
def elipse(cx, cy, rx, ry): return {(x, y) for x in range(64) for y in range(64) if oval(x, y, cx, cy, rx, ry)}
def espelha(pts, eixo=32): return list(pts)+[(2*eixo-x, y) for x, y in reversed(pts) if x != eixo]
def anda(s, dx, dy): return {(x+dx, y+dy) for x, y in s}

class Retrato(Tela):
    def __init__(t, fundo, brilho):
        super().__init__(64, 64, 7)
        t.dentro = {(x, y) for x in range(4, 60) for y in range(4, 60)}
        t.pinta(t.dentro, fundo); t.pinta(elipse(32, 28, 25, 24), brilho)
    def pinta(t, s, c, so=None):
        for x, y in s:
            if (x, y) in t.dentro: t.set(x, y, c, so)
    def massa(t, s, rampa, luz=(2, 2), sombra=(5, 3), contorno=True):
        """Volume de 4 tons: a luz vem de cima e da esquerda, e a sombra fica do outro lado."""
        fundo, escuro, meio, claro = rampa
        if contorno: t.pinta({(x+i, y+j) for x, y in s for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))}-s, "A")
        t.pinta(s, meio)
        t.pinta(s-anda(s, *luz), claro)
        t.pinta(s-anda(s, -sombra[0], -sombra[1]), escuro)
        t.pinta(s-anda(s, -max(1, sombra[0]//2-1), -max(1, sombra[1]//2)), fundo)
    def moldura(t):
        for y in range(64):
            for x in range(64):
                b = min(x, y, 63-x, 63-y)
                if b < 2 or (b == 2 and (x in (2, 61)) == (y in (2, 61)) and x in (2, 61)): t.g[y][x] = "."
                elif b == 2: t.g[y][x] = "A"
                elif b == 3: t.g[y][x] = "J" if (y == 3 or x == 3) and x+y < 40 else "H" if y == 3 or x == 3 else "D"
        for x, y in ((3, 3), (60, 3), (3, 60), (60, 60)): t.g[y][x] = "A"

# --- caras: "w" branco do olho, "i" cor do olho, "z" sombra da pele. O olho direito é o espelho, mas a íris olha para o mesmo lado.
OLHO = {
  "bright": ["..AAAA..", ".AwwwwA.", "AwwAAwwA", "AwwAWAwA", ".wwAiAw.", ".zwiiwz.", "..zzzz.."],
  "smile":  ["........", "..AAAA..", "AAwwwwAA", ".wwAAww.", ".wwiAww.", ".zwiiwz.", "..zzzz.."],
  "sigh":   ["........", "..zzzz..", ".zzzzzz.", "AAAAAAAA", ".wwAAww.", ".zwiiwz.", "..zzzz.."],
  "angry":  ["........", "AAA.....", ".wAAAA..", ".wwAAAAA", ".wwiAww.", ".zzzzzz.", "........"],
}
# Sobrancelha esquerda: onde começa, sobre o canto do olho, e o desenho.
CENHO = {
  "bright": (0, -4, ["..bbbb..", ".bbbbbb.", "bb....b."]),
  "smile":  (0, -2, ["..bbbb..", "bbbbbbb.", "b......."]),
  "sigh":   (0, -3, [".....bbb", "...bbbb.", ".bbbb...", "bb......"]),
  "angry":  (0, -2, ["bb......", "bbbb....", ".bbbbbb.", "...bbbbb"]),
}
# Para quem usa aba: a sobrancelha não sobe por baixo dela.
BAIXO = {**CENHO, "bright": (0, -2, ["..bbbb..", "bbbbbbbb"]), "smile": (0, -1, ["..bbbbb.", "bbbbbbb."]), "sigh": (0, -2, [".....bbb", "..bbbbb.", "bbbb...."])}
BOCA = {
  "bright": ["AA.........AA", ".AAAAAAAAAAA.", ".AWWWWWWWWWA.", ".ArWWWWWWWrA.", "..ArrXXXrrA..", "...ArXXXrA...", "....AAAAA...."],
  "smile":  [".............", "A...........A", ".A.........A.", "..AA.....AA..", "....AAAAA....", ".....zzz.....", "............."],
  "sigh":   [".............", ".............", "...AAAA......", "..A....AAAA..", ".............", "....zzzz.....", "............."],
  "angry":  [".............", "...AAAAAAA...", ".AAWWAWWAWAA.", "AAWWWAWWAWWAA", "A.AAAAAAAAA.A", "....zzzzz....", "............."],
}
def rosto(t, cara, y=27, afasta=4, olho="S", branco="W", cenho="C", sombra="G", boca=39, cx=32, olhos=OLHO, bocas=BOCA, cenhos=CENHO, dente=None, gota=None):
    """Desenha a expressão. `afasta`: do meio até cada olho. `boca`: a linha de cima dela."""
    troca = lambda l, m: "".join(m.get(c, c) for c in l)
    m = {"w": branco, "i": olho, "z": sombra}
    e = [troca(l, m) for l in olhos[cara]]
    t.carimbo(cx-afasta-8, y, e)
    t.carimbo(cx+afasta, y, [l[::-1] for l in e])
    if cara == "bright": t.set(cx+afasta+3, y+3, "W"); t.set(cx+afasta+4, y+3, "A")
    if cenho: testa(t, cara, y, afasta, cenho, cx, cenhos)
    b = [troca(l, m) for l in bocas[cara]]
    t.carimbo(cx-6, boca, b)
    if dente and cara in ("bright", "angry"): t.box(cx+2, boca+2, cx+3, boca+3, dente, "W")
    if cara == "sigh": t.carimbo(*(gota or (14, y+1)), ["..A..", ".AUA.", ".AUA.", "AUTTA", "AUTSA", ".AAA."])   # gota de suor
def testa(t, cara, y, afasta=4, cenho="C", cx=32, cenhos=CENHO, erguida=0):
    """As sobrancelhas. `erguida`: quanto a da direita sobe a mais."""
    dx, dy, s = cenhos[cara]
    s = [l.replace("b", cenho) for l in s]
    t.carimbo(cx-afasta-8+dx, y+dy, s); t.carimbo(cx+afasta-dx, y+dy-erguida, [l[::-1] for l in s])
def nariz(t, claro, escuro, x=32, y=31, h=7, larg=2):
    t.box(x-1, y, x-1, y+h-2, claro); t.box(x+1, y+1, x+1, y+h-1, escuro)
    t.box(x-larg, y+h-1, x+larg, y+h-1, escuro); t.box(x-larg, y+h-2, x-1, y+h-2, claro); t.set(x+larg, y+h-2, escuro)
def ombros(t, rampa, larg=27, y=48, pescoco=("G", "E"), gola=None):
    t.massa(poli([(26, 40), (38, 40), (39, 56), (25, 56)]), (pescoco[1],)*2+(pescoco[0],)*2)
    s = liso(*espelha([(32, y+4), (25, y+2), (32-larg+4, y+4), (32-larg, y+9), (32-larg-1, 70), (32, 74)]))
    t.massa(s, rampa, luz=(1, 2), sombra=(6, 1))
    return s
def cabeca(t, rampa, pts, **k):
    s = liso(*espelha(pts)); t.massa(s, rampa, **k); return s
def orelhas(t, rampa, y=32, x=17, r=(3, 5)):
    for cx in (x, 64-x): t.massa(elipse(cx, y, *r), rampa, luz=(1, 1), sombra=(2, 1))

def caminhoneiro(cara):
    t = Retrato("s", "D")
    o = ombros(t, ("D", "D", "F", "H"), 27, 47)
    colete = {p for p in o if abs(p[0]-31.5) > 9+(p[1]-50)*-.35}
    t.pinta(colete, "I"); t.pinta({p for p in colete if p[0] > 46}, "R"); t.pinta({p for p in colete if 53 <= p[1] <= 55}, "Y"); t.pinta({p for p in colete if p[1] == 56}, "y")
    orelhas(t, ("E", "G", "O", "L"))
    s = cabeca(t, ("E", "G", "O", "L"), [(32, 9), (22, 11), (17, 20), (17, 32), (19, 42), (25, 49), (32, 51)], luz=(1, 2))
    barba = {(x, y) for x, y in s if y > 34 and not (abs(x-31.5) < 9 and y < 38) and (abs(x-31.5) > 14.5-(y-34)*.55 or y > 37)}
    t.pinta(barba, "E"); t.pinta({p for p in barba if p[0] > 40 or p[1] > 47}, "C")
    for x, y in ((20, 41), (24, 46), (29, 48), (35, 47)): t.pinta({(x, y), (x+1, y), (x+1, y+1)}, "G", "E")
    bigode = liso((32, 36), (25, 37), (21, 41), (26, 40), (32, 39), (38, 40), (43, 41), (39, 37)); t.pinta(bigode, "C")
    nariz(t, "L", "G", y=31, h=6, larg=3); t.box(30, 36, 34, 36, "E")
    # boné
    copa = liso(*espelha([(32, 5), (22, 6), (16, 12), (15, 22), (24, 21), (32, 20)]))
    t.massa(copa, ("r", "R", "R", "I"), luz=(2, 2), sombra=(7, 1))
    t.massa(elipse(32, 14, 7, 5.5), ("O", "L", "W", "W"), luz=(1, 1), sombra=(2, 1))
    t.carimbo(28, 11, ["..SSS...", ".STTSS..", "yyyyyyyy", ".SSSSs..", "..Sss..."])
    aba = liso((13, 22), (20, 19), (32, 18), (44, 19), (51, 22), (50, 25), (42, 23), (32, 22), (22, 23), (14, 25))
    t.massa(aba, ("s", "s", "S", "T"), luz=(0, 1), sombra=(3, 1))
    t.pinta({(x, y) for x, y in s if 23 <= y <= 25}, "G", "OL")
    rosto(t, cara, y=27, olho="S", cenho="C", boca=40, sombra="G", cenhos=BAIXO)
    # fone, do lado da sombra, com o microfone
    t.massa(elipse(48, 32, 4, 6), ("B", "D", "F", "H"), luz=(1, 1), sombra=(2, 2))
    t.linha([(49, 38), (48, 44), (43, 47)], "A"); t.box(40, 46, 43, 48, "A"); t.box(41, 47, 42, 47, "H")
    return t

def colecionadora(cara):
    t = Retrato("r", "C")
    # coque atrás da cabeça
    t.massa(elipse(32, 11, 10, 7), ("F", "H", "J", "W"), luz=(2, 2), sombra=(5, 2))
    t.massa(liso(*espelha([(32, 8), (19, 11), (13, 22), (14, 34), (19, 39), (32, 38)])), ("F", "H", "J", "W"), luz=(2, 2), sombra=(6, 2))
    ombros(t, ("v", "v", "V", "Q"), 26, 49, ("O", "G"))
    # gola alta, aberta em leque
    for l in ([(24, 60), (12, 38), (9, 44), (12, 60)], [(40, 60), (52, 38), (55, 44), (52, 60)]): t.massa(poli(l), ("v", "V", "V", "Q"), luz=(1, 1), sombra=(2, 0))
    orelhas(t, ("G", "O", "L", "L"), 33, 18)
    s = cabeca(t, ("O", "O", "L", "W"), [(32, 13), (23, 15), (18, 22), (18, 32), (20, 40), (26, 47), (32, 49)], luz=(1, 2), sombra=(5, 2))
    # cabelo repartido por cima da testa
    t.massa(liso((32, 11), (21, 12), (15, 20), (16, 31), (19, 26), (24, 20), (33, 17), (41, 20), (46, 27), (48, 31), (49, 20), (43, 12)), ("F", "H", "J", "W"), luz=(1, 2), sombra=(4, 1))
    for l in ([(22, 14), (18, 22)], [(28, 13), (21, 20)], [(39, 13), (46, 22)]): t.linha(l, "H", "JW")
    t.linha([(24, 7), (30, 10)], "F", "JW"); t.linha([(34, 5), (38, 12)], "F", "JH")
    # presilha de ouro com pedra
    t.massa(poli([(24, 14), (40, 14), (38, 18), (26, 18)]), ("e", "y", "Y", "L"), luz=(1, 1), sombra=(3, 1)); t.massa(elipse(32, 15, 3, 3), ("k", "K", "K", "U"), luz=(1, 1), sombra=(1, 1))
    nariz(t, "W", "O", y=30, h=7, larg=2)
    t.linha([(24, 40), (23, 42)], "O", "L"); t.linha([(40, 40), (41, 42)], "G", "OL")
    labios = {**BOCA, "smile": [".............", "A...........A", ".A..RR.RR..A.", "..AArrrrrAA..", "...RRRRRRR...", "....rrrrr....", "............."],
      "sigh": [".............", "....RR.RR....", "..rrrrrrrrr..", ".A.RRRRRRR.A.", "....rrrrr....", ".............", "............."],
      "angry": [".............", "....RR.RR....", "...rrrrrrr...", "..ARRRRRRRA..", ".A..rrrrr..A.", ".............", "............."]}
    rosto(t, cara, y=26, olho="V", cenho="F", boca=39, sombra="O", bocas=labios)
    # monóculo de ouro com corrente
    t.anel(40, 30.5, 6.6, "y", larg=.7); t.pinta({(x, y) for x, y in elipse(40, 30.5, 7.4, 7.4) if x+y < 67 and t.get(x, y) == "y"}, "Y")
    t.linha([(46, 34), (49, 41), (48, 49)], "y")
    for x in (17, 47): t.massa(elipse(x, 41, 2, 3), ("e", "y", "Y", "L"), luz=(1, 1), sombra=(1, 1))
    t.massa(elipse(32, 55, 4, 4), ("k", "k", "K", "U"), luz=(1, 1), sombra=(2, 2)); t.anel(32, 55, 4.6, "Y", larg=.6)
    return t

def contrabandista(cara):
    t = Retrato("m", "B")
    ombros(t, ("B", "D", "F", "H"), 28, 46, ("E", "C"))
    # capuz por fora, forro por dentro
    t.massa(liso(*espelha([(32, 5), (21, 8), (13, 18), (11, 32), (13, 44), (22, 52), (32, 54)])), ("B", "D", "F", "H"), luz=(2, 2), sombra=(6, 2))
    t.massa(liso(*espelha([(32, 11), (23, 13), (17, 22), (16, 34), (19, 44), (32, 50)])), ("A", "A", "B", "B"), luz=(0, 0), sombra=(5, 2))
    s = cabeca(t, ("C", "E", "G", "O"), [(32, 13), (24, 15), (19, 22), (19, 32), (21, 41), (27, 47), (32, 48)], luz=(1, 2), sombra=(6, 2))
    t.pinta({(x, y) for x, y in s if y < 21}, "C"); t.pinta({(x, y) for x, y in s if y in (21, 22)}, "E")
    # barba por fazer
    t.pinta({(x, y) for x, y in s if y > 36 and (abs(x-31.5) > 8.5 or y > 44) and (x+y) % 2 == 0}, "E", "GO")
    # óculos de solda na testa
    t.massa(poli([(17, 14), (47, 14), (47, 20), (17, 20)]), ("C", "C", "E", "G"), luz=(0, 1), sombra=(3, 1))
    for cx in (25, 39): t.massa(elipse(cx, 17, 6, 5), ("e", "y", "Y", "L"), luz=(1, 1), sombra=(2, 2)); t.massa(elipse(cx, 17, 4, 3), ("s", "S", "T", "U"), luz=(1, 1), sombra=(2, 1))
    nariz(t, "O", "E", y=30, h=7, larg=3)
    # espião: em repouso, olha de lado para a porta
    olhos = {**OLHO, "smile": ["........", "..AAAA..", "AAwwwwAA", ".AAwwww.", ".Aiwwww.", ".ziwwwz.", "..zzzz.."], "sigh": ["........", "..zzzz..", ".zzzzzz.", "AAAAAAAA", ".AAwwww.", ".iiwwwz.", "..zzzz.."]}
    direito = {"smile": ["........", "..AAAA..", "AAwwwwAA", ".AAwwww.", ".Aiwwww.", ".ziwwwz.", "..zzzz.."], "sigh": ["........", "..zzzz..", ".zzzzzz.", "AAAAAAAA", ".AAwwww.", ".iiwwwz.", "..zzzz.."]}
    meio = {**BOCA, "smile": [".............", "............A", "...........A.", ".AAAAAAAAAA..", "....zzzzz....", ".............", "............."]}
    rosto(t, cara, y=26, olho="Y", branco="L", cenho="A", boca=39, sombra="E", olhos=olhos, bocas=meio, dente="Y")
    if cara in direito: t.carimbo(36, 26, ["".join({"w": "L", "i": "Y", "z": "E"}.get(c, c) for c in l) for l in direito[cara]])
    # cicatriz na bochecha
    t.linha([(21, 35), (25, 41)], "O"); t.linha([(22, 35), (26, 41)], "C")
    for x, y in ((21, 38), (24, 37)): t.box(x, y, x+1, y, "O")
    # lenço
    t.massa(liso((19, 47), (32, 51), (45, 47), (48, 52), (40, 57), (32, 59), (24, 57), (16, 52)), ("r", "r", "R", "I"), luz=(1, 2), sombra=(5, 1))
    for x, y in ((22, 52), (28, 54), (35, 54), (41, 52)): t.box(x, y, x+1, y+1, "L", "RrI")
    return t

def cultivadora(cara):
    t = Retrato("v", "D")
    # folhas de trás
    FOLHA = ("m", "M", "n", "N")
    for l in ([(32, 20), (18, 3), (12, 9), (18, 20)], [(32, 20), (46, 3), (52, 9), (46, 20)], [(24, 22), (6, 14), (5, 23), (18, 30)], [(40, 22), (58, 14), (59, 23), (46, 30)], [(20, 28), (6, 34), (8, 42), (20, 40)], [(44, 28), (58, 34), (56, 42), (44, 40)]):
        f = liso(*l); t.massa(f, ("m", "m", "M", "n"), luz=(1, 2), sombra=(3, 2))
        t.linha([((l[1][0]+l[2][0])/2, (l[1][1]+l[2][1])/2), ((l[0][0]+l[3][0])/2, (l[0][1]+l[3][1])/2)], "m", "Mn")
    ombros(t, ("e", "e", "y", "Y"), 24, 49, ("M", "m"))
    t.pinta({(x, y) for x, y in t.dentro if y > 51 and abs(x-31.5) < 8}, "J", "eyY"); t.pinta({(x, y) for x, y in t.dentro if y > 51 and 4 < x-31.5 < 8}, "H", "J")
    for x in (21, 40): t.box(x, 50, x+3, 59, "E", "eyYJH"); t.box(x, 50, x, 59, "G", "E"); t.box(x+1, 54, x+2, 55, "Y")
    s = cabeca(t, FOLHA, [(32, 11), (23, 13), (17, 21), (17, 32), (20, 41), (26, 47), (32, 49)], luz=(1, 2), sombra=(5, 2))
    # franja de folhas
    for l in ([(32, 9), (20, 11), (14, 22), (17, 27), (24, 22), (31, 14)], [(31, 9), (44, 11), (50, 22), (47, 27), (40, 22), (33, 14)]):
        t.massa(liso(*l), ("m", "M", "M", "n"), luz=(1, 2), sombra=(3, 1))
    t.linha([(29, 12), (17, 22)], "m", "Mn"); t.linha([(35, 12), (47, 22)], "m", "Mn")
    t.massa(liso((32, 6), (28, 11), (30, 19), (32, 21), (34, 19), (36, 11)), FOLHA, luz=(1, 1), sombra=(2, 1)); t.linha([(32, 9), (32, 18)], "M", "nN")
    # flor
    for dx, dy in ((0, -4), (4, -1), (3, 4), (-3, 4), (-4, -1)): t.massa(elipse(46+dx, 14+dy, 3, 3), ("r", "X", "X", "L"), luz=(1, 1), sombra=(2, 2))
    t.massa(elipse(46, 14, 2.6, 2.6), ("y", "y", "Y", "L"), luz=(1, 1), sombra=(1, 1), contorno=False)
    nariz(t, "N", "M", y=32, h=5, larg=1)
    for x, y in ((21, 36), (24, 38), (40, 38), (43, 36)): t.box(x, y, x+1, y, "M", "nN")
    rosto(t, cara, y=26, olho="y", branco="L", cenho="m", boca=39, sombra="M")
    return t

def inspetor(cara):
    t = Retrato("F", "H")
    ombros(t, ("B", "s", "s", "S"), 28, 47, ("G", "E"))
    t.massa(poli([(26, 47), (38, 47), (35, 60), (29, 60)]), ("H", "J", "W", "W"), luz=(1, 1), sombra=(2, 1)); t.massa(poli([(30, 49), (34, 49), (35, 60), (29, 60)]), ("A", "B", "B", "D"), luz=(1, 1), sombra=(1, 1))
    for x in (5, 47): t.massa(poli([(x, 53), (x+12, 51), (x+12, 55), (x, 57)]), ("e", "y", "Y", "L"), luz=(1, 1), sombra=(2, 1))
    orelhas(t, ("E", "G", "O", "L"), 32, 16)
    s = cabeca(t, ("E", "G", "O", "L"), [(32, 12), (22, 13), (17, 20), (17, 34), (18, 43), (24, 50), (32, 51)], luz=(1, 2), sombra=(5, 2))
    # costeletas grisalhas
    for x in (17, 45): t.box(x, 24, x+1, 33, "H", "EGOL"); t.box(x, 24, x, 33, "J", "H")
    # quepe
    t.massa(liso((32, 5), (20, 5), (9, 11), (12, 18), (18, 20), (46, 20), (52, 18), (55, 11), (44, 5)), ("B", "s", "s", "S"), luz=(2, 2), sombra=(6, 2))
    t.massa(poli([(17, 17), (47, 17), (47, 22), (17, 22)]), ("e", "y", "y", "Y"), luz=(0, 1), sombra=(4, 0))
    t.massa(liso((15, 23), (22, 21), (32, 20), (42, 21), (49, 23), (46, 27), (32, 25), (18, 27)), ("A", "A", "B", "F"), luz=(0, 1), sombra=(3, 1))
    t.massa(liso((32, 7), (27, 9), (28, 15), (32, 19), (36, 15), (37, 9)), ("e", "y", "Y", "L"), luz=(1, 1), sombra=(2, 2)); t.massa(elipse(32, 12, 2, 2), ("s", "S", "T", "U"), luz=(1, 1), sombra=(1, 1), contorno=False)
    nariz(t, "L", "G", y=30, h=7, larg=3)
    rosto(t, cara, y=28, olho="F", cenho="D", boca=42, sombra="G", cenhos=BAIXO)
    # bigode por cima do lábio
    t.massa(liso((32, 37), (26, 38), (20, 43), (22, 44), (28, 42), (32, 41), (36, 42), (42, 44), (44, 43), (38, 38)), ("F", "H", "J", "W"), luz=(1, 1), sombra=(3, 1), contorno=False)
    t.linha([(32, 38), (32, 40)], "H")
    return t

def novato(cara):
    t = Retrato("s", "S")
    ombros(t, ("H", "J", "W", "W"), 25, 50, ("O", "G"))
    t.massa(poli([(22, 50), (42, 50), (40, 55), (24, 55)]), ("R", "R", "I", "O"), luz=(0, 1), sombra=(4, 0))
    t.massa(poli([(40, 55), (50, 55), (50, 61), (40, 61)]), ("s", "S", "T", "U"), luz=(1, 1), sombra=(2, 1))
    orelhas(t, ("G", "O", "L", "W"), 33, 14, (5, 6))
    for x in (12, 49): t.box(x+1, 31, x+1, 35, "O")
    s = cabeca(t, ("G", "O", "L", "W"), [(32, 13), (22, 15), (17, 22), (17, 33), (20, 42), (27, 48), (32, 49)], luz=(1, 2), sombra=(4, 2))
    # topete ruivo
    t.massa(liso((16, 27), (15, 19), (22, 16), (42, 16), (49, 19), (48, 27), (44, 22), (39, 25), (35, 20), (29, 25), (25, 20), (20, 25)), ("E", "G", "G", "O"), luz=(1, 2), sombra=(4, 1))
    # capacete grande demais, meio torto
    t.massa(liso((31, 3), (20, 5), (13, 13), (13, 20), (32, 17), (52, 21), (52, 13), (43, 5)), ("e", "y", "Y", "L"), luz=(2, 2), sombra=(6, 2))
    t.massa(liso((9, 20), (18, 16), (32, 15), (46, 17), (56, 22), (53, 24), (42, 20), (32, 19), (18, 20), (11, 23)), ("e", "y", "Y", "L"), luz=(0, 1), sombra=(3, 1))
    t.linha([(26, 4), (24, 9), (25, 14)], "y", "YL"); t.linha([(39, 4), (42, 9), (42, 14)], "e", "Yy")
    t.massa(elipse(33, 10, 5, 4), ("F", "H", "J", "W"), luz=(1, 1), sombra=(2, 2)); t.massa(elipse(33, 10, 3, 2.4), ("T", "U", "W", "W"), luz=(1, 1), sombra=(1, 1))
    t.carimbo(17, 11, ["AA..", ".eA.", "..A."])
    nariz(t, "W", "O", y=33, h=5, larg=1)
    for x, y in ((20, 37), (23, 38), (26, 37), (37, 37), (40, 38), (43, 37)): t.box(x, y, x+1, y, "G", "LOW")
    grande = {**OLHO, "smile": ["..AAAA..", ".AwwwwA.", "AwwAAwwA", "AwwAAwwA", ".wwiiww.", ".zwiiwz.", "..zzzz.."]}
    rosto(t, cara, y=26, olho="M", cenho="E", boca=39, sombra="O", olhos=grande)
    if cara == "bright": t.box(31, 41, 31, 42, "A")
    return t

def cientista(cara):
    t = Retrato("C", "E")
    # cabelo arrepiado, só dos lados
    for l in ([(22, 30), (14, 12), (12, 20), (4, 17), (10, 26), (4, 30), (11, 34), (6, 42), (20, 40)], [(42, 30), (50, 12), (52, 20), (60, 17), (54, 26), (60, 30), (53, 34), (58, 42), (44, 40)]): t.massa(poli(l), ("H", "J", "W", "W"), luz=(1, 1), sombra=(3, 2))
    ombros(t, ("H", "J", "W", "W"), 26, 49, ("k", "k"))
    t.massa(poli([(26, 49), (38, 49), (32, 61)]), ("v", "V", "V", "Q"), luz=(1, 1), sombra=(3, 1))
    t.linha([(25, 49), (31, 59)], "H"); t.linha([(39, 49), (33, 59)], "H")
    s = cabeca(t, ("k", "k", "K", "U"), [(32, 5), (22, 7), (15, 15), (15, 26), (20, 37), (26, 46), (32, 48)], luz=(1, 2), sombra=(6, 2))
    # rugas de tanto pensar, e manchas
    for a, b, y in ((27, 36, 9), (25, 38, 12)): t.box(a, y, b, y, "k", "KU"); t.box(a-1, y-1, a, y-1, "k", "KU"); t.box(b, y-1, b+1, y-1, "k", "KU")
    for x, y, r in ((20, 14, 2), (45, 13, 2.2)): t.pinta(elipse(x, y, r, r), "k", "KU")
    nariz(t, "U", "k", y=32, h=6, larg=2)
    rosto(t, cara, y=25, olho="I", branco="L", cenho=None, boca=39, sombra="k", gota=(13, 11))
    # óculos redondos e grossos, com uma lente trincada
    for cx in (24, 40):
        t.anel(cx, 28.5, 7.4, "A", larg=1.5); t.anel(cx, 28.5, 7.4, "y", larg=.6); t.pinta({(x, y) for x, y in elipse(cx, 28.5, 8.2, 8.2) if x-cx+y-28.5 < -5 and t.get(x, y) == "y"}, "Y")
    t.box(31, 27, 32, 28, "y"); t.box(31, 26, 32, 26, "A"); t.box(31, 29, 32, 29, "A")
    t.linha([(44, 23), (42, 26), (45, 28)], "W")
    testa(t, cara, {"bright": 17, "smile": 19, "sigh": 18, "angry": 21}[cara], cenho="W")
    t.linha([(9, 26), (16, 27)], "A"); t.linha([(48, 27), (55, 26)], "A")
    # caneta e medidor no bolso
    t.box(43, 53, 50, 53, "H"); t.box(44, 50, 45, 56, "R"); t.box(47, 51, 48, 56, "S")
    return t

def revendedor(cara):
    t = Retrato("k", "m")
    ombros(t, ("r", "r", "X", "X"), 28, 48, ("G", "E"))
    t.massa(poli([(24, 47), (40, 47), (32, 62)]), ("G", "G", "O", "L"), luz=(1, 1), sombra=(3, 1))
    # lapelas e corrente
    for l in ([(24, 46), (13, 49), (20, 54), (17, 56), (31, 62)], [(40, 46), (51, 49), (44, 54), (47, 56), (33, 62)]): t.massa(poli(l), ("v", "v", "V", "Q"), luz=(1, 1), sombra=(3, 0))
    for i, x in enumerate(range(25, 40, 2)): y = 50+int(5*(1-((x-32)/7)**2)); t.box(x, y, x+1, y, "Y" if i % 2 else "L"); t.box(x, y+1, x+1, y+1, "y")
    orelhas(t, ("E", "G", "O", "L"), 32, 17)
    s = cabeca(t, ("E", "G", "O", "L"), [(32, 9), (22, 11), (18, 19), (18, 31), (21, 40), (28, 49), (32, 51)], luz=(1, 2), sombra=(5, 2))
    # cabelo lambido para trás
    t.massa(liso((32, 5), (21, 7), (15, 15), (15, 28), (18, 29), (20, 20), (25, 16), (32, 19), (39, 16), (44, 20), (46, 29), (49, 28), (49, 15), (43, 7)), ("A", "B", "B", "F"), luz=(1, 2), sombra=(5, 1))
    for l in ([(25, 8), (19, 17)], [(30, 7), (24, 14)], [(35, 7), (39, 14)], [(41, 9), (45, 17)]): t.linha(l, "F", "BF"); t.linha([(x+1, y) for x, y in l], "D", "B")
    t.linha([(22, 10), (18, 17)], "H", "BFD")
    nariz(t, "L", "G", y=30, h=7, larg=2)
    # bigode fino
    ladino = {**BOCA, "smile": [".............", "............A", "...........A.", "AA......AAA..", "..AAAAAA.....", "....zzzz.....", "............."]}
    t.linha([(25, 39), (31, 37)], "B"); t.linha([(33, 37), (39, 39)], "B")
    rosto(t, cara, y=26, olho="M", cenho=None, boca=40, sombra="G", bocas=ladino, dente="Y")
    testa(t, cara, 26, cenho="B", erguida=3 if cara == "smile" else 0)
    t.massa(elipse(16, 38, 1.6, 1.6), ("y", "Y", "Y", "L"), luz=(1, 1), sombra=(1, 1))
    return t

CLIENTES = caminhoneiro, colecionadora, contrabandista, cultivadora, inspetor, novato, cientista, revendedor
if __name__ == "__main__":
    for c in CLIENTES:
        if sys.argv[1:] and c.__name__ not in sys.argv[1:]: continue
        for cara in CARAS: t = c(cara); t.moldura(); t.salva(f"{c.__name__}-{cara}")
