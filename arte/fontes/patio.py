# O que fica em cima do chão: os móveis da oficina, os cascos, as placas, os painéis, os cabos, o rebocador e o amontoado das bordas. Uso: arte/prompts.md.
# Inclinado: vê-se o topo e a frente. A base do desenho é a base do bloco da frente; o que é alto sobe por cima do bloco de trás.
import sys
from tela import *
from mundo import BRANCO, LARANJA, cilindro_em_pe, salva_quadros
MADEIRA, CINZA, AMARELO, ESCURO = "CEEGO", "BDFHJ", "eyyYL", "AabbD"

def borrao(t, cx, cy, rx, ry, cores, so, fase=0):
    """Mancha de borda irregular: ferrugem, buraco ou tinta. `cores` vai de dentro para fora."""
    for y in range(int(cy-ry*1.5), int(cy+ry*1.5)+1):
        for x in range(int(cx-rx*1.5), int(cx+rx*1.5)+1):
            a = math.atan2(y-cy, x-cx); r = 1+.22*math.sin(3*a+fase)+.14*math.sin(7*a+fase*2.3)
            q = math.hypot((x+.5-cx)/rx, (y+.5-cy)/ry)/r
            if q < 1: t.set(x, y, cores[min(len(cores)-1, int(q*len(cores)))], so)
def caixa(t, x0, y0, x1, topo, y1, rampa):
    """Caixa vista de frente e de cima: o topo claro, de y0 a topo, e a frente até y1."""
    d, l, m, h, j = rampa
    t.box(x0, y0, x1, y1, "A"); t.box(x0+1, y0+1, x1-1, topo, h); t.box(x0+1, y0+1, x1-1, y0+1, j); t.box(x0+1, topo, x1-1, topo, j)
    t.box(x0+1, topo+1, x1-1, y1-1, m); t.box(x0+1, topo+1, x0+1, y1-1, h); t.box(x1-2, topo+1, x1-1, y1-1, l); t.box(x0+1, y1-2, x1-1, y1-1, l)
def pes(t, xs, y0, y1, c="F"):
    for x in xs: t.box(x-1, y0, x+3, y1, "A"); t.box(x, y0, x+2, y1-1, c); t.box(x+2, y0, x+2, y1-1, "B")

# ───────── Oficina ─────────
def bancada():
    """Montar e ligar: tampo de aço, morsa, luminária e a alavanca."""
    t = Tela(64, 58); pes(t, (5, 55), 40, 55); t.box(7, 46, 56, 48, "A"); t.box(8, 46, 55, 47, "D")
    caixa(t, 2, 24, 61, 37, 43, CINZA)
    for x in range(8, 58, 8): t.set(x, 30, "F"); t.set(x+3, 34, "F")
    t.box(40, 47, 52, 53, "A"); t.box(41, 48, 51, 52, "G"); t.box(41, 48, 51, 48, "O"); t.box(45, 50, 47, 50, "A")
    t.box(7, 21, 17, 30, "A"); t.box(8, 22, 16, 25, "S"); t.box(8, 22, 16, 22, "T"); t.box(10, 26, 14, 29, "s"); t.box(4, 27, 7, 28, "J")  # morsa
    t.tubo([(50, 30), (50, 12), (40, 7)], 1.2, CINZA); t.corpo(dentro((32, 4), (42, 3), (44, 11), (30, 12)), AMARELO, fino=True); t.box(32, 12, 42, 13, "L")
    t.box(24, 27, 34, 33, "A"); t.box(25, 28, 33, 32, "B"); t.box(26, 29, 28, 31, "R"); t.box(30, 29, 32, 31, "N")  # mostrador
    t.tubo([(34, 32), (41, 35), (47, 32)], .8, "rrRRI", False)
    return t
def desmontador():
    """O berço do objeto: cavalete amarelo, garra no alto e a Pistola deitada."""
    t = Tela(64, 62)
    for x in (4, 54): t.box(x, 8, x+5, 59, "A"); t.box(x+1, 9, x+4, 58, "y"); t.box(x+1, 9, x+1, 58, "Y"); t.box(x+4, 9, x+4, 58, "e")
    t.box(3, 6, 60, 13, "A"); t.box(4, 7, 59, 11, "Y"); t.box(4, 7, 59, 7, "L"); t.box(4, 11, 59, 12, "y")
    for x in range(8, 56): 
        for y in range(8, 11): 
            if (x+y) % 10 < 4: t.set(x, y, "B")
    caixa(t, 2, 33, 61, 46, 53, "ABDFH"); pes(t, (8, 52), 54, 59, "D")
    t.box(26, 12, 37, 18, "A"); t.box(27, 13, 36, 17, "F"); t.box(27, 13, 36, 13, "J"); t.box(31, 18, 32, 24, "J"); t.box(30, 18, 30, 24, "A"); t.box(33, 18, 33, 24, "A")
    for d in (-1, 1): t.linha([(31.5+d*2, 24), (31.5+d*8, 29), (31.5+d*6, 34)], "A"); t.linha([(31.5+d*2, 25), (31.5+d*7, 29), (31.5+d*5, 34)], "H")
    t.corpo(dentro((12, 34), (50, 34), (52, 39), (34, 41), (31, 46), (23, 46), (24, 41), (12, 41)), CINZA, fino=True); t.box(44, 36, 50, 38, "I"); t.box(26, 36, 32, 38, "T"); t.box(15, 36, 22, 37, "G")
    return t
def balcao():
    """Sete blocos de balcão e o sino no oitavo. A frente, com a listra, é do lado do cliente."""
    t = Tela(256, 46); caixa(t, 0, 8, 255, 22, 43, MADEIRA); t.box(0, 23, 255, 24, "C")
    for x in range(1, 255):
        if x % 23 == 0: t.box(x, 10, x, 21, "E", "GO")
        t.set(x, 38, "y" if (x//6) % 2 else "B"); t.set(x, 39, "Y" if (x//6) % 2 else "B"); t.set(x, 40, "y" if (x//6) % 2 else "B")
    for x in range(8, 250, 31): t.box(x, 27, x+24, 35, "C"); t.box(x+1, 28, x+24, 35, "E"); t.box(x+1, 35, x+24, 35, "G")
    t.borda = 0
    # Caixa registradora, balança, papéis e o sino.
    t.box(44, 2, 62, 18, "A"); t.box(45, 3, 61, 8, "k"); t.box(47, 4, 59, 7, "B"); t.box(49, 5, 55, 6, "N"); t.box(45, 9, 61, 17, "K"); t.box(45, 9, 61, 9, "U")
    for x in range(47, 60, 4):
        for y in (11, 14): t.box(x, y, x+1, y+1, "W")
    t.box(96, 12, 116, 18, "A"); t.box(97, 13, 115, 17, "H"); t.box(97, 13, 115, 13, "W"); t.box(102, 6, 110, 12, "A"); t.box(103, 7, 109, 11, "W"); t.linha([(106, 11), (108, 8)], "R")
    t.carimbo(150, 12, ["AAAAAAAAAA", "AWWWWWWWJA", "AWHHHWHWJA", "AWWHHHWWJA", "AAAAAAAAAA"]); t.carimbo(166, 15, ["AAAAAA", "ALLLLA", "AAAAAA"])
    t.box(229, 16, 249, 19, "A"); t.box(230, 17, 248, 18, "e"); t.bola(239, 11, 7.5, 7, BRONZE); t.box(230, 12, 248, 16, "A"); t.box(231, 13, 247, 15, "y"); t.box(232, 13, 238, 14, "L"); t.box(238, 1, 240, 4, "A"); t.box(239, 2, 239, 3, "Y")
    return t
def prateleira():
    """Três andares de peça, contra a parede de cima."""
    t = Tela(96, 64); t.box(2, 2, 93, 61, "A"); t.box(3, 3, 92, 60, "B")
    for y in (20, 38, 56): t.box(3, y, 92, y+4, "A"); t.box(3, y, 92, y+1, "J"); t.box(3, y+2, 92, y+3, "F")
    for x in (3, 46, 90): t.box(x, 3, x+2, 60, "F"); t.box(x, 3, x, 60, "J"); t.box(x+3, 4, x+3, 60, "A", "B")
    def lata(x, b, w, h, r): t.box(x, b-h, x+w, b, "A"); t.box(x+1, b-h+1, x+w-1, b, r[2]); t.box(x+1, b-h+1, x+1+w//4, b, r[3]); t.box(x+1, b-h+1, x+w-1, b-h+1, r[4]); t.box(x+w-1, b-h+2, x+w-1, b, r[1])
    for x, b, w, h, r in ((8, 19, 9, 11, COBRE), (19, 19, 7, 8, CIANO), (28, 19, 14, 10, CINZA), (52, 19, 11, 12, MUSGO), (66, 19, 8, 7, AMARELO), (76, 19, 11, 10, "rRRIO"),
                          (8, 37, 14, 9, CIANO), (24, 37, 8, 12, CINZA), (35, 37, 8, 7, COBRE), (51, 37, 16, 8, CINZA), (70, 37, 8, 13, CIANO), (80, 37, 8, 8, MUSGO),
                          (8, 55, 20, 12, MADEIRA), (30, 55, 12, 9, MADEIRA), (52, 55, 12, 13, "rRRIO"), (67, 55, 20, 10, MADEIRA)): lata(x, b, w, h, r)
    t.bola(16, 30, 3, 2.4, AMARELO); t.box(54, 31, 64, 32, "T"); t.box(12, 48, 22, 50, "L")
    return t
def escritorio():
    """Mesa com terminal, rádio e as encomendas pregadas."""
    t = Tela(64, 60); caixa(t, 2, 26, 61, 38, 55, MADEIRA); t.box(36, 42, 57, 52, "A"); t.box(37, 43, 56, 46, "G"); t.box(37, 48, 56, 51, "G"); t.box(45, 44, 48, 45, "Y"); t.box(45, 49, 48, 50, "Y"); t.box(8, 42, 30, 57, "A"); t.box(9, 43, 29, 56, "B")
    t.box(8, 6, 34, 30, "A"); t.box(9, 7, 33, 27, "F"); t.box(9, 7, 33, 7, "J"); t.box(9, 7, 9, 27, "H"); t.box(12, 10, 30, 23, "A"); t.box(13, 11, 29, 22, "m"); t.box(15, 30, 27, 32, "A"); t.box(16, 30, 26, 31, "D")
    for y, w in ((13, 11), (16, 7), (19, 13)): t.box(15, y, 15+w, y, "N")
    t.box(40, 17, 57, 30, "A"); t.box(41, 18, 56, 29, "G"); t.box(41, 18, 56, 18, "O"); t.bola(46, 24, 3.4, 3.4, "AABDF"); t.box(51, 21, 54, 22, "Y"); t.box(51, 25, 54, 26, "B"); t.linha([(54, 17), (59, 4)], "J"); t.set(59, 3, "R")
    t.carimbo(38, 32, ["AAAAAAAAAA", "AWWWWWWWJA", "AWHHHHHWJA", "AAAAAAAAAA"])
    return t
def quadro():
    """Lousa com um esquema a giz: as habilidades, apagadas até a etapa 10B."""
    t = Tela(64, 40); t.box(2, 2, 61, 37, "A"); t.box(3, 3, 60, 36, "E"); t.box(3, 3, 60, 3, "O"); t.box(6, 6, 57, 32, "m"); t.box(6, 6, 57, 6, "A"); t.box(8, 34, 30, 35, "J")
    for x, y in ((31, 10), (17, 18), (31, 18), (45, 18), (12, 27), (22, 27), (41, 27), (50, 27)): t.carimbo(x-2, y-2, [".MMM.", "M...M", "M...M", "M...M", ".MMM."])
    for a, b in (((31, 13), (31, 15)), ((29, 12), (19, 16)), ((33, 12), (43, 16)), ((16, 21), (13, 24)), ((18, 21), (21, 24)), ((44, 21), (42, 24)), ((46, 21), (49, 24))): t.linha([a, b], "M")
    return t
def lampada():
    t = Tela(20, 34); t.box(3, 2, 6, 31, "A"); t.box(4, 3, 5, 30, "F"); t.tubo([(5, 6), (13, 6)], 1, CINZA); t.corpo(dentro((8, 7), (17, 7), (18, 13), (7, 13)), CINZA, fino=True); t.box(9, 13, 16, 15, "L"); t.box(8, 14, 8, 15, "Y"); t.box(17, 14, 17, 15, "Y")
    return t
def gerador():
    """Encostado na parede de fora, com os cabos que entram na oficina."""
    t = Tela(56, 52); caixa(t, 4, 14, 44, 24, 46, "FHJWW"); t.respiro(9, 29, 3, 10); t.box(33, 28, 41, 42, "A"); t.box(34, 29, 40, 41, "G"); t.box(34, 29, 40, 29, "O"); t.box(36, 32, 38, 34, "N"); t.box(36, 37, 38, 38, "A")
    t.box(10, 4, 18, 16, "A"); t.box(11, 5, 17, 15, "F"); t.box(11, 5, 12, 15, "J"); t.box(12, 5, 16, 6, "B"); borrao(t, 26, 18, 7, 3, "GGO", "WJ", 1); borrao(t, 8, 40, 4, 5, "EGG", "JHW", 2)
    t.tubo([(43, 38), (50, 42), (50, 30), (48, 14), (50, 7)], 1.6, "rrRRI", anel=7)
    return t

# ───────── Pátio ─────────
def casco(w=132, h=66, semente=3, fase=0):
    """Um pedaço de foguete deitado, rasgado na ponta direita. O bico, à esquerda, é mais fino."""
    t = Tela(w, h, semente); cy, R = h*.5, h*.5-5
    def raio(x): return R*min(1, .52+.48*min(1, max(0, (x-4)/(w*.3)))**.6)
    dentes = [t.rnd.randrange(-7, 6) for _ in range(h//5+2)]
    def fim(y): i = y//5; return w-14+dentes[i]+(dentes[i+1]-dentes[i])*(y % 5)//5-10*abs((y-cy)/R)**2
    for y in range(h):
        for x in range(w):
            r = raio(x); k = (y+.5-cy)/r
            if x < 4 or abs(k) > 1 or x > fim(y): continue
            t.set(x, y, "J" if k < -.8 else "W" if k < -.28 else "J" if k < .18 else "H" if k < .5 else "F" if k < .8 else "D")
    for x0 in range(int(w*.24), w-20, max(20, w//6)):  # emendas em arco: dão o volume
        for y in range(h):
            k = (y+.5-cy)/raio(x0)
            if abs(k) < 1: x = int(x0-7*math.sqrt(1-k*k)); t.set(x, y, "D" if k > .4 else "F", "WJHF"); t.set(x+1, y, "J" if k > .18 else "W", "JHW")
    FER = "WJHFD"
    for cx, cyy, rx, ry, f in ((w*.3, cy-R*.5, 10, 6, 1), (w*.52, cy+R*.35, 13, 7, 2+fase), (w*.74, cy-R*.55, 12, 6, 3), (w*.16, cy+R*.1, 7, 7, 4), (w*.66, cy+R*.72, 11, 4, 5)): borrao(t, cx, cyy, rx, ry, "GGOG" if cyy < cy else "EGGE", FER, f)
    # O buraco do lado e a boca rasgada, com as costelas e os cabos lá dentro.
    hx, hy = w*.42, cy-R*.05; borrao(t, hx, hy, w*.11, R*.44, "aaaaaE", FER+"GOE", 1.4+fase)
    for d in (-6, 2): t.linha([(hx+d, hy-R*.3), (hx+d+2, hy+R*.3)], "b", "a")
    t.linha([(hx-8, hy+2), (hx, hy+6), (hx+8, hy+1)], "R", "ab")
    for y in range(h):
        k = (y+.5-cy)/R
        if abs(k) > .98: continue
        a, b = fim(y)-9*math.sqrt(1-k*k)-3, fim(y)
        for x in range(int(a), int(b)+1):
            if t.get(x, y) != ".": t.set(x, y, "E" if x > b-2 else "a" if x > a+1 else "A")
    for d, c in ((-.45, "R"), (.05, "D"), (.5, "G")): t.tubo([(w-27, cy+R*d), (w-17, cy+R*d+4), (w-9, cy+R*d+11)], 1, {"R": "rrRRI", "D": CINZA, "G": COBRE}[c])
    t.recorta(); return t
def placa(n):
    """Chapa torta, caída no chão."""
    t = Tela(56, 34, n); f = [dentro((4, 16), (16, 5), (33, 8), (51, 5), (48, 18), (52, 27), (30, 25), (18, 30), (10, 24)), dentro((5, 8), (28, 4), (50, 12), (44, 27), (27, 24), (16, 29), (7, 21))][n]
    for y in range(34):
        for x in range(56):
            if f(x, y): t.set(x, y, "W" if f(x, y) and not f(x-1, y-2) else "J" if (x+y*2) % 46 < 30 else "H")
            elif f(x, y-3): t.set(x, y, "F")
    borrao(t, 18+n*14, 15, 8, 5, "GGOG", "WJH", n); borrao(t, 38-n*18, 17, 7, 5, "EGOG", "WJH", n+2); t.linha([(24, 7), (27, 24)], "F", "WJH"); borrao(t, 31, 19-n*6, 4, 3, "aaE", "WJHGO", 2)
    t.recorta(); return t
def paineis():
    """Quatro placas solares, na ponta de um mastro partido."""
    t = Tela(100, 72); t.tubo([(8, 66), (30, 50), (52, 36)], 4, CINZA, anel=6)
    for x, y in ((28, 4), (58, 16), (16, 30), (48, 42)):
        g = dentro((x, y+10), (x+22, y), (x+36, y+14), (x+13, y+26)); b = dentro((x+2, y+10), (x+22, y+2), (x+34, y+14), (x+13, y+24))
        for j in range(72):
            for i in range(100):
                if b(i, j):
                    u, v = ((i-x)*.94+(j-y)*-.0), (i-x)*.42+(j-y)
                    t.set(i, j, "S" if int(u) % 8 == 0 or int(v) % 7 == 0 else "s" if (i+j) % 31 > 4 else "T")
                elif g(i, j): t.set(i, j, "O" if j < y+12 else "G")
                elif g(i, j-3): t.set(i, j, "E")
    t.recorta(); return t
def cabos(n):
    """Laços de mangueira largados no chão."""
    t = Tela(96, 52, n); P = [((4, 40), (20, 20), (44, 12), (66, 20), (70, 34), (54, 42), (36, 36), (32, 22), (50, 8), (90, 10)), ((4, 12), (26, 8), (46, 20), (40, 38), (22, 42), (14, 30), (30, 20), (60, 26), (76, 42), (92, 36))][n]
    def curva(p, passo=6): 
        out = []
        for i in range(len(p)-1):
            a, b, c, d = p[max(0, i-1)], p[i], p[i+1], p[min(len(p)-1, i+2)]
            for k in range(passo): u = k/passo; out.append(tuple(.5*(2*b[z]+(c[z]-a[z])*u+(2*a[z]-5*b[z]+4*c[z]-d[z])*u*u+(3*b[z]-a[z]-3*c[z]+d[z])*u**3) for z in (0, 1)))
        return out+[p[-1]]
    t.tubo(curva(P), 2, CINZA, anel=8); t.tubo(curva([(x+2, 50-y) for x, y in P][::-1]), 1.7, [COBRE, "rrRRI"][n], anel=9); t.recorta(); return t
def tralha(nome):
    """Coisas de um bloco: caixa, pneu, barril, motor, antena e a máquina inteira, amassada, que se acha na sucata."""
    t = Tela(40, 44)
    if nome == "caixa": caixa(t, 4, 12, 34, 22, 40, MADEIRA); t.linha([(6, 24), (32, 38)], "E"); t.linha([(32, 24), (6, 38)], "E"); t.box(4, 30, 34, 30, "C"); t.carimbo(16, 14, ["RR..RR", ".RRRR.", "RR..RR"])
    if nome == "pneu": t.aro(20, 28, 5, 12, "ABDFH"); t.anel(20, 28, 8.5, "B", "DFH")
    if nome == "barril": cilindro_em_pe(t, 9, 29, 12, 36, "sSSTU"); t.box(10, 20, 28, 21, "s"); t.box(10, 30, 28, 31, "s"); t.bola(19, 12, 3, 1.3, "AAAAA", False); borrao(t, 15, 27, 5, 4, "EGO", "sSTU", 2)
    if nome == "motor":
        caixa(t, 5, 16, 33, 24, 39, CINZA)
        for x in range(8, 32, 5): t.box(x, 27, x+2, 36, "B"); t.box(x+3, 27, x+3, 36, "H")
        t.tubo([(10, 18), (12, 8), (24, 7), (28, 17)], 2.2, COBRE); borrao(t, 27, 21, 5, 3, "GO", "HJF", 1)
    if nome == "maquina":
        caixa(t, 4, 14, 35, 22, 39, MUSGO); t.box(7, 25, 19, 36, "A"); t.box(8, 26, 18, 35, "B"); t.box(21, 25, 32, 26, "N"); t.box(21, 29, 32, 30, "m"); t.box(21, 33, 32, 34, "m")
        t.linha([(9, 27), (12, 33), (10, 41)], "R"); t.linha([(13, 27), (14, 34), (17, 42)], "Y"); t.linha([(16, 28), (19, 35), (23, 40)], "T")
        t.tubo([(25, 16), (30, 7), (37, 10)], 2.2, CINZA); t.linha([(28, 23), (31, 28), (29, 32), (33, 38)], "A"); borrao(t, 11, 18, 6, 2.5, "CE", "GOE", 1); borrao(t, 28, 36, 5, 2.5, "AC", "EGC", 2); t.box(14, 15, 16, 16, "L")
    if nome == "antena": t.linha([(20, 40), (20, 14)], "J"); t.linha([(21, 40), (21, 14)], "F"); t.linha([(13, 41), (20, 33), (28, 41)], "F"); t.bola(18, 12, 12, 8, "FHJWW"); t.bola(20, 13, 8, 5, "DFHJJ", False); t.linha([(20, 13), (29, 4)], "G"); t.box(28, 3, 30, 5, "R")
    t.recorta(); return t
def monte(n):
    """O amontoado que fecha o pátio: silhueta escura, com cabos e pontas de chapa. Afina nos dois lados, para um cobrir a emenda do outro."""
    t = Tela(160, 96, 30+n); r = t.rnd; alto = [r.random()*22 for _ in range(9)]
    def topo(x): i = x/160*8; k = int(i); u = i-k; u = u*u*(3-2*u); return 14+(alto[k]*(1-u)+alto[min(8, k+1)]*u)+62*abs(x/160*2-1)**2.6
    def base(x): return 92-22*abs(x/160*2-1)**3
    for x in range(3, 157):
        for y in range(int(topo(x)), int(base(x))): t.set(x, y, "a" if y > topo(x)+5+(x*7 % 5) else "b")
    for _ in range(14):  # chapas e canos meio enterrados
        x, y, a = r.randrange(14, 130), r.randrange(24, 78), r.random()*2-1; w, h = r.randrange(12, 30), r.randrange(7, 15)
        f = dentro((x, y), (x+w, y+a*9), (x+w-3, y+a*9+h), (x+4, y+h)); m = r.choice((("c", "b"), ("F", "D"), ("D", "B"), ("E", "C"), ("H", "F"), ("d", "c")))
        for j in range(max(0, y-12), min(96, y+28)):
            for i in range(x, min(160, x+w+2)):
                if f(i, j): t.set(i, j, "A" if not (f(i+1, j) and f(i, j+1)) else m[0] if not f(i-1, j-2) else m[1], "abABCDEFHcd")
    for _ in range(22):
        x, y = r.randrange(10, 124), r.randrange(34, 86)
        g = Tela(160, 96); g.tubo([(x, y), (x+r.randrange(5, 10), y-r.randrange(3, 10)), (x+r.randrange(12, 18), y-r.randrange(2, 9)), (x+r.randrange(20, 32), y+r.randrange(-3, 10))], 1.3, r.choice(("abbcc", "aBDDF", "aCCEE", "abrrR", "aBBsS", "aBDFH")), anel=7)
        for j in range(96):
            for i in range(160):
                if g.g[j][i] != "." and t.g[j][i] != ".": t.g[j][i] = g.g[j][i]
    return t
def rebocador():
    """O rebocador espacial, pousado e de guindaste parado."""
    t = Tela(164, 132, 8)
    CAS = dentro((5, 78), (18, 72), (150, 66), (160, 62), (156, 84), (138, 104), (112, 114), (42, 116), (18, 106))
    for y in range(132):
        for x in range(164):
            if not CAS(x, y): continue
            k = y-(78-(x-5)*.085); t.set(x, y, "W" if k < 4 else "J" if k < 7 else "F" if k < 20 and x < 90 else "D" if k < 20 else "F" if k < 24 and x < 60 else "D" if k < 25 else "I" if k < 28 and x < 70 else "R" if k < 34 and x < 110 else "r")
    for y in range(76, 112, 9):
        for x in range(10, 158): 
            if CAS(x, y) and t.get(x, y) in "FD": t.set(x, int(y-(x-5)*.06), "B", "FD")
    DECK = dentro((18, 77), (150, 69), (146, 78), (100, 83), (26, 84))
    for y in range(66, 86):
        for x in range(14, 152):
            if DECK(x, y): t.set(x, y, "a" if not DECK(x, y-3) else "b" if (x+y) % 9 else "c")
    for x, y in ((58, 97), (126, 90)): t.aro(x, y, 3.5, 7.5, "ABDFH")
    t.box(26, 92, 38, 96, "A"); t.box(27, 93, 37, 95, "B")
    # Cabine, com o teto laranja e o que há em cima dele.
    t.box(28, 38, 84, 82, "A"); t.box(29, 39, 64, 81, "J"); t.box(29, 39, 46, 81, "W"); t.box(65, 39, 83, 81, "H"); t.box(65, 39, 66, 81, "W")
    for x, w in ((32, 12), (48, 13), (69, 11)): t.box(x, 46, x+w, 58, "A"); t.box(x+1, 47, x+w-1, 57, "s"); t.linha([(x+2, 53), (x+7, 47)], "T"); t.linha([(x+2, 55), (x+9, 48)], "S")
    t.box(34, 64, 46, 74, "A"); t.box(35, 65, 45, 73, "G"); t.box(37, 67, 38, 71, "C"); t.box(41, 67, 42, 71, "C"); t.box(70, 62, 80, 81, "A"); t.box(71, 63, 79, 81, "F"); t.box(77, 71, 78, 72, "Y")
    t.corpo(dentro((22, 30), (80, 28), (90, 36), (88, 43), (26, 44), (20, 38)), "EGGOO", fino=True); t.box(22, 40, 87, 42, "E", "GO")
    cilindro_em_pe(t, 30, 37, 24, 31, CINZA); t.bola(54, 25, 7, 6, BRANCO); cilindro_em_pe(t, 70, 77, 20, 31, BRANCO); t.linha([(46, 32), (46, 3)], "W"); t.linha([(47, 32), (47, 3)], "F"); t.linha([(39, 9), (54, 13)], "H"); t.linha([(40, 17), (53, 20)], "H")
    # Guindaste.
    t.box(94, 58, 114, 80, "A"); t.box(95, 59, 113, 68, "O"); t.box(95, 69, 113, 79, "G"); t.box(108, 59, 113, 79, "E"); t.box(98, 62, 105, 66, "B")
    for a, b in (((99, 58), (136, 12)), ((109, 58), (143, 16))): t.tubo([a, b], 1.8, "eyYYL")
    for k in range(6): x, y = 101+k*6.6, 53-k*8; t.linha([(x, y), (x+9, y+1)], "y"); t.linha([(x, y), (x+12, y-5)], "e")
    t.box(133, 8, 145, 19, "A"); t.box(134, 9, 144, 18, "O"); t.box(134, 9, 144, 9, "L"); t.linha([(141, 19), (141, 46)], "A"); t.linha([(137, 19), (137, 46)], "A"); t.bola(139, 50, 4, 4, AMARELO); t.tubo([(139, 55), (143, 60), (139, 64), (135, 61)], 1.2, CINZA)
    borrao(t, 24, 88, 8, 3, "GOG", "WJFD", 1); borrao(t, 104, 78, 9, 3, "EG", "WJFDbc", 2); borrao(t, 76, 47, 4, 3, "GO", "JHW", 3); borrao(t, 142, 76, 7, 4, "EGO", "WJFD", 4)
    t.recorta(); return t

def doca():
    """Onde os clientes pousam: chapa grossa, listra na borda e luzes nos cantos."""
    t = Tela(164, 76); t.box(2, 2, 161, 73, "A"); t.box(3, 3, 160, 65, "D"); t.box(3, 66, 160, 72, "B"); t.box(3, 66, 160, 66, "F")
    for x in range(3, 161, 32): t.box(x, 3, x, 65, "F"); t.box(x+1, 3, x+1, 65, "B")
    t.box(3, 34, 160, 34, "B"); t.box(3, 35, 160, 35, "F")
    for x in range(3, 161):
        for y in (4, 5, 6, 62, 63, 64): t.set(x, y, ("Y" if y % 2 else "y") if (x+y) % 12 < 6 else "B")
    t.anel(82, 35, 21, "y", larg=1.3); t.anel(82, 35, 13, "F", larg=.6)
    for a, b in (((82, 9), (82, 17)), ((82, 53), (82, 61)), ((56, 35), (64, 35)), ((100, 35), (108, 35))): t.linha([a, b], "y")
    for x, y in ((9, 11), (152, 11), (9, 56), (152, 56)): t.bola(x+.5, y+.5, 3, 3, "rRRIO"); t.set(x-1, y-1, "L")
    t.ferrugem([(40, 48), (118, 18), (24, 22), (136, 46)], "DF"); t.riscos([(44, 20, 14), (108, 50, 11), (126, 30, 9)], so="D", claro="F", escuro="B")
    return t
def nave(passo):
    """A nave dos sonhos no pátio, inclinada: o mesmo casco, as mesmas cores e os 4 estados de nave.py. Vê-se o dorso, com as duas asas abertas."""
    t = Tela(288, 112, 11); velho = passo == 0
    ASA_L = dentro((92, 36), (150, 38), (118, 6), (88, 4)); ASA_P = dentro((84, 74), (160, 74), (122, 106), (78, 108))
    LEME = dentro((58, 42), (96, 40), (72, 8), (54, 10)); CASCO = dentro((44, 40), (70, 30), (190, 29), (236, 38), (270, 52), (279, 60), (268, 68), (232, 82), (188, 90), (70, 90), (44, 78))
    CABINE = dentro((196, 36), (222, 40), (244, 50), (238, 58), (208, 56), (190, 48))
    # Cavaletes, motor ou o lugar dele.
    for x in (84, 206): t.box(x, 84, x+22, 104, "A"); t.box(x+1, 85, x+21, 90, "H"); t.box(x+1, 91, x+21, 103, "D"); t.linha([(x+2, 92), (x+20, 103)], "F"); t.linha([(x+20, 92), (x+2, 103)], "F")
    t.corpo(ASA_L, FERRO if velho else ACO, fino=True)
    if passo >= 2:
        for cy in (48, 70):
            t.corpo(dentro((8, cy-14), (26, cy-8), (26, cy+8), (8, cy+14)), BRONZE, fino=True); t.bola(10, cy, 3.4, 10, "sSTUW" if passo == 3 else "ABBDF"); t.cilindro(27, cy-9, 46, cy+9, ACO)
            for x in (31, 39): t.box(x, cy-9, x+2, cy+9, "y"); t.box(x, cy-7, x+2, cy-5, "L")
    else:
        t.box(38, 44, 46, 76, "A"); t.box(39, 45, 45, 75, "D"); t.box(39, 45, 45, 45, "H")
        for a, c in (((40, 50), "R"), ((40, 60), "S"), ((40, 69), "Y")): t.linha([a, (32, a[1]+4), (28, a[1]+13)], c)
    for y in range(112):  # o casco, redondo: a luz cai por cima
        for x in range(288):
            if not CASCO(x, y): continue
            borda = not all(CASCO(x+i, y+j) for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))); alto = next(k for k in range(70) if not CASCO(x, y-k)); total = alto+next(k for k in range(70) if not CASCO(x, y+k)); v = alto/max(1, total)
            t.set(x, y, "A" if borda else "J" if v < .1 else "W" if v < .22 and not velho else "J" if v < .36 else "H" if v < .6 else "F" if v < .82 else "D")
    for x0 in (74, 104, 142, 180, 214):
        for y in range(30, 90):
            x = int(x0-6*math.sqrt(max(0, 1-((y-60)/31)**2)))
            if CASCO(x, y) and CASCO(x, y+2) and CASCO(x, y-2): t.set(x, y, "D", "WJHF"); t.set(x+1, y, "J", "HF")
    for x in range(62, 262):  # a faixa da frota corre pelo flanco
        for y in range(70, 76):
            if CASCO(x, y+4): t.set(x, y, ("E" if (x*7+y*3) % 5 else "F") if velho else "O" if y == 70 else "G" if y > 73 else "I", "WJHFD")
    t.corpo(ASA_P, FERRO if velho else ACO, fino=True); t.corpo(LEME, FERRO if velho else ACO, fino=True)
    for x, y in ((92, 80), (112, 80), (132, 80), (92, 96), (106, 92)): t.rebite(x, y)
    for i in range(5):  # vigias
        x = 112+i*15; t.bola(x, 62, 4.4, 4.4, FERRO if velho else BRONZE); t.bola(x, 62, 2.8, 2.8, {0: "AAAAA", 1: "ABBBD", 2: "BsssS", 3: "yYYLW"}[passo])
    t.corpo(CABINE, "CEGGO" if velho else "eyyYL", fino=True); vidro = {0: "AAABB", 1: "ABBDF", 2: "BsssS", 3: "STTUW"}[passo]
    for y in range(36, 60):
        for x in range(190, 246):
            if all(CABINE(x+i, y+j) for i, j in ((3, 0), (-3, 0), (0, 3), (0, -3), (2, 2), (-2, -2), (2, -2), (-2, 2))): t.set(x, y, vidro[max(0, min(4, 4-(x-194+(y-38)*2)//17))])
    t.linha([(214, 38), (219, 57)], "E" if velho else "y", vidro)
    if velho:
        for cx, cy, rx, ry, f in ((92, 56, 15, 14, 1), (152, 46, 20, 9, 2.4), (176, 76, 14, 8, 4)):
            borrao(t, cx, cy, rx, ry, "aaaaaE", "WJHFDEGO", f)
            for d in range(-16, 18, 8): t.linha([(cx+d, cy-ry), (cx+d-3, cy+ry)], "F", "a"); t.linha([(cx+d+1, cy-ry), (cx+d-2, cy+ry)], "D", "a")
        for cx, cy, rx, ry, f in ((124, 34, 9, 4, 1), (212, 76, 12, 5, 2), (250, 62, 9, 4, 3), (66, 82, 9, 4, 5), (112, 97, 10, 5, 1.5)): borrao(t, cx, cy, rx, ry, "GOG", "WJHFDE", f)
        t.linha([(146, 42), (154, 50), (150, 54)], "R", "a"); t.linha([(88, 50), (94, 60)], "S", "a")
        for y in range(4, 22):
            for x in range(50, 80):
                if x-52 > (y-4)*.7+(y % 3): t.set(x, y, ".", "ACEGOFDH")
    else:
        t.chapa(80, 44, 24, 18, MUSGO); t.chapa(140, 38, 26, 12, FERRO); t.chapa(168, 78, 20, 9, TURQUESA); t.solda([(128, 36), (128, 50)])
        t.riscos([(76, 38, 12), (176, 42, 14), (232, 66, 10)], so="H"); borrao(t, 246, 72, 8, 3, "EG", "HFD", 2)
        for x in (104, 128, 152): t.box(x, 98 if x < 120 else 92, x+6, (98 if x < 120 else 92)+1, "Y" if passo == 3 else "B", "FHDJ")
    if passo == 3: t.box(70, 9, 72, 11, "R"); t.set(71, 9, "I"); t.box(118, 8, 120, 10, "N"); t.box(112, 101, 115, 103, "R"); t.set(113, 101, "I"); t.box(268, 58, 272, 61, "L")
    t.recorta(); return t

TUDO = {"bench": bancada, "stripper": desmontador, "counter": balcao, "shelf": prateleira, "office": escritorio, "board": quadro, "lamp": lampada, "generator": gerador,
        "hull0": casco, "hull1": lambda: casco(88, 48, 9, 2.2), "sheet0": lambda: placa(0), "sheet1": lambda: placa(1), "panels": paineis, "cables0": lambda: cabos(0), "cables1": lambda: cabos(1),
        **{e: (lambda n=n: tralha(n)) for e, n in (("crate", "caixa"), ("tyre", "pneu"), ("barrel", "barril"), ("engine", "motor"), ("antenna", "antena"), ("wreck", "maquina"))}, **{f"heap{n}": (lambda n=n: monte(n)) for n in range(3)}, "tug": rebocador, "dock": doca, **{f"yard-ship{n}": (lambda n=n: nave(n)) for n in range(4)}}
if __name__ == "__main__":
    for nome in sys.argv[1:] or TUDO: TUDO[nome]().salva(nome)
