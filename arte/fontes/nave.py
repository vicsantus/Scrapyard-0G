# A nave dos sonhos, de lado, com o bico para a direita: 224x64. O casco é um só; cada reparo troca um pedaço dele.
# 0 carcaça, 1 casco fechado, 2 motor no lugar, 3 luzes acesas. Uso: arte/prompts.md.
from tela import *

def dentro(*pts):
    """Teste de "está dentro" de um contorno qualquer."""
    lados = list(zip(pts, pts[1:]+pts[:1]))
    def f(x, y):
        a = False
        for (x0, y0), (x1, y1) in lados:
            if (y0 <= y+.5) != (y1 <= y+.5) and x+.5 < x0+(y+.5-y0)*(x1-x0)/(y1-y0): a = not a
        return a
    return f
CASCO = dentro((46, 19), (58, 14), (140, 14), (166, 17), (196, 26), (214, 35), (206, 40), (176, 46), (60, 47), (46, 42))
LEME = dentro((56, 17), (68, 4), (86, 4), (80, 17))
PORAO = dentro((90, 44), (98, 53), (146, 53), (156, 44))
ASA = dentro((64, 35), (112, 35), (100, 45), (54, 45))
CABINE = dentro((152, 19), (160, 10), (174, 12), (188, 24), (180, 27), (154, 26))
COSTELAS = range(62, 200, 14)
VIGIAS = [(100, 25), (112, 25), (124, 25), (136, 25)]
# Onde o casco se perdeu: por aqui se veem as costelas.
BURACOS = [dentro((62, 17), (84, 17), (90, 24), (82, 33), (66, 31)), dentro((104, 19), (132, 18), (142, 27), (130, 34), (118, 30), (102, 33)), dentro((116, 38), (150, 36), (156, 43), (138, 51), (112, 49)), dentro((182, 27), (198, 30), (202, 36), (190, 41), (178, 36))]

def cavaletes(t):
    for x in (76, 166):
        t.box(x-9, 58, x+9, 61, "A"); t.box(x-8, 59, x+8, 60, "F"); t.box(x-8, 59, x+8, 59, "H")
        for d in (-1, 1): t.linha([(x+d*3, 47), (x+d*6, 58)], "A"); t.linha([(x+d*4, 47), (x+d*7, 58)], "D"); t.linha([(x+d*5, 47), (x+d*8, 58)], "A")
        t.box(x-7, 46, x+7, 48, "A"); t.box(x-6, 47, x+6, 47, "y")

def motor(t, aceso):
    # O sino, os anéis e o corpo, da esquerda para a direita.
    t.corpo(dentro((14, 17), (28, 24), (28, 38), (14, 45)), BRONZE, fino=True)
    for x in (18, 22): t.box(x, 18, x, 44, "e", "yYL")
    t.box(14, 19, 15, 43, "A"); t.box(15, 20, 16, 42, "I" if aceso else "D"); t.box(16, 22, 16, 40, "Y" if aceso else "B")
    t.cilindro(30, 21, 47, 41, ACO)
    for x in (33, 40): t.box(x, 20, x+2, 42, "A"); t.box(x+1, 21, x+1, 41, "y"); t.box(x+1, 22, x+1, 27, "Y")
    t.box(27, 25, 29, 37, "A"); t.box(27, 26, 29, 36, "D"); t.box(27, 26, 29, 27, "H")  # o pescoço do sino
    for y, d in ((18, 1), (44, -1)): t.tubo([(33, y+d*2), (35, y), (50, y), (56, y+d*2)], 1.3, COBRE)

def suporte(t):
    """O lugar do motor, vazio: o aro e os cabos soltos."""
    t.box(40, 22, 46, 40, "A"); t.box(41, 23, 45, 39, "D"); t.box(41, 23, 45, 23, "H"); t.box(42, 26, 44, 36, "A")
    for y in (24, 38): t.box(36, y, 40, y+1, "F"); t.set(35, y, "A"); t.set(35, y+1, "A")
    t.linha([(40, 28), (35, 30), (33, 35)], "R"); t.linha([(40, 31), (36, 34), (36, 39)], "S"); t.linha([(40, 34), (38, 37), (38, 42)], "Y")

def casco(t, passo):
    velho = passo == 0
    t.corpo(LEME, FERRO if velho else ACO, fino=True)
    t.corpo(PORAO, ACO, base=1)
    t.corpo(CASCO, ACO, base=2)
    # Emendas das chapas.
    for x in (60, 94, 146, 178):
        for y in range(16, 46):
            if CASCO(x, y) and CASCO(x, y+2) and CASCO(x, y-2): t.set(x, y, "D", "FHJ"); t.set(x+1, y, "H", "F")
    # A faixa da frota.
    for x in range(96, 206):
        for y in (32, 33, 34):
            if CASCO(x+3, y) and CASCO(x, y): t.set(x, y, ("E" if (x*7+y*3) % 5 else "F") if velho else "G" if y == 34 else "O" if y == 32 else "I", "FHD")
    # Porta do porão, com a listra de perigo.
    t.box(66, 20, 88, 21, "A"); t.box(66, 20, 67, 33, "A"); t.box(87, 20, 88, 33, "A"); t.box(68, 22, 86, 33, "D" if velho else "F"); t.box(68, 22, 86, 22, "H")
    for x in range(68, 87): t.box(x, 31, x, 33, "Y" if (x//3) % 2 else "B")
    t.corpo(ASA, FERRO if velho else ACO, base=1 if not velho else 2, fino=True)
    for x, y in ((66, 39), (78, 39), (90, 39)): t.rebite(x, y)
    for x, y in ((98, 16), (118, 16), (138, 16), (160, 42), (172, 41)): t.set(x, y, "J"); t.set(x+1, y+1, "D")

def cabine(t, passo):
    aro, vidro = "CEGGO" if passo == 0 else "eyyYL", {0: "AAABB", 1: "ABBDF", 2: "BsssS", 3: "STTUW"}[passo]
    t.corpo(CABINE, aro, fino=True)
    for y in range(12, 25):
        for x in range(154, 186):
            if all(CABINE(x+i, y+j) for i, j in ((3, 0), (-3, 0), (0, 3), (0, -3), (2, 2), (-2, -2), (2, -2), (-2, 2))): t.set(x, y, vidro[max(0, min(4, 4-(x-156+(y-12)*2)//11))])
    t.linha([(169, 13), (173, 25)], aro[1], vidro)
    if passo == 0:  # quebrada: só sobraram cacos
        for x, y in ((160, 21), (161, 22), (166, 15), (175, 21), (176, 20)): t.set(x, y, "H", vidro)
    if passo == 3: t.carimbo(159, 15, ["WW", "W."], vidro)

def vigias(t, passo):
    for i, (x, y) in enumerate(VIGIAS):
        t.bola(x, y, 4, 4, BRONZE if passo else FERRO); t.bola(x, y, 2.4, 2.4, {0: "AAAAA", 1: "ABBBD", 2: "BsssS", 3: "yYYLW"}[passo])

def carcaca(t):
    for f in BURACOS:
        for y in range(t.h):
            for x in range(t.w):
                if f(x, y) and t.get(x, y) != ".":
                    borda = not all(f(x+i, y+j) for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1)))
                    costela = min((x-c) % 14 for c in (62,))
                    t.set(x, y, "E" if borda and (x+y) % 3 else "C" if borda else "F" if costela == 0 else "D" if costela == 1 else "A" if y % 9 else "B")
    # Metade do leme se foi.
    for y in range(3, 14):
        for x in range(70, 90):
            if x-70 > (y-3)*.7+(y % 3): t.set(x, y, ".")
    t.linha([(120, 20), (124, 27), (121, 32)], "R"); t.linha([(128, 20), (126, 26), (130, 31)], "S")
    t.ferrugem([(50, 22), (92, 17), (96, 38), (148, 20), (166, 30), (170, 40), (58, 30), (152, 30), (106, 41), (204, 33), (88, 26)], "FDHJ")
    for x, y, n in ((56, 34, 7), (98, 35, 9), (150, 33, 8), (174, 32, 9)): t.escorre(x, y, n, 2)

def remendos(t):
    """Casco fechado com o que havia: cada chapa é de uma cor."""
    t.chapa(108, 36, 18, 9, MUSGO); t.chapa(130, 38, 14, 9, FERRO); t.chapa(182, 28, 14, 8, TURQUESA); t.chapa(70, 6, 10, 8, FERRO)
    t.solda([(148, 22), (148, 29)])
    t.riscos([(62, 18, 9), (108, 19, 11), (150, 40, 10), (186, 25, 7), (48, 36, 6)], so="F")
    t.ferrugem([(51, 20), (92, 17), (168, 42), (100, 41)], "FDH"); t.escorre(94, 36, 7, 2); t.escorre(178, 37, 5, 2)

def nave(passo):
    t = Tela(224, 64, 11)
    cavaletes(t)
    if passo >= 2: motor(t, passo == 3)
    casco(t, passo)
    if passo < 2: suporte(t)
    vigias(t, passo)
    if passo == 0: carcaca(t)
    else: remendos(t)
    cabine(t, passo)
    if passo == 3:
        # O motor em marcha lenta: um jato curto, em faixas duras. E as luzes de posição.
        for x in range(4, 14):
            r = 1.5+(x-4)*.85
            for y in range(20, 43):
                q = abs(y+.5-31.5)/r
                if q < 1: t.set(x, y, "W" if q < .3 and x > 8 else "U" if q < .55 and x > 6 else "T" if q < .85 else "S", ".")
        t.box(76, 3, 78, 4, "R"); t.set(77, 3, "I"); t.box(208, 33, 210, 34, "N"); t.set(209, 33, "W")
        for x in (102, 118, 134): t.box(x, 50, x+5, 51, "Y"); t.box(x+1, 50, x+4, 50, "L")
        t.box(68, 24, 86, 24, "Y"); t.box(70, 23, 84, 23, "L")
    elif passo:
        for x in (102, 118, 134): t.box(x, 50, x+5, 51, "B")
    t.recorta(); t.salva(f"nave{passo}")

for passo in range(4): nave(passo)
