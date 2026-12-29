# Motor Orgânico: coração de carne e quitina, vãos com borda de osso, consertos de aço à direita.
from tela import *
CARNE, OSSO, BRASA = "ACrRX", "eyLLW", "rRIYL"
LOBOS = ((66, 70, 59, 62), (180, 64, 58, 53), (68, 142, 60, 44), (178, 140, 56, 45), (120, 148, 24, 30))
t = Tela(256, 192, 31)
# artérias em cima e bocal de aço à direita, por trás
for a, r in (([(104, 40), (108, 24), (120, 13)], 8), ([(150, 34), (146, 13)], 7)): t.tubo(a, r, "ArRXO", anel=5)
t.bola(121, 11, 7, 5, "ACCrR"); t.bola(146, 10, 6, 4, "ACCrR")
t.cilindro(224, 120, 249, 160, ACO)
for x in (236, 243): t.box(x, 120, x, 160, "B"); t.box(x+1, 120, x+1, 160, "H", "FD")
t.box(248, 126, 249, 154, "I"); t.box(249, 132, 249, 148, "Y")
dentro = lambda x, y: any(oval(x, y, *l) for l in LOBOS) or cham(x, y, 46, 40, 206, 152, 4)
t.corpo(dentro, CARNE)
for y in range(192):   # fibras de músculo, seguindo cada lobo
    for x in range(256):
        if t.get(x, y) != "r": continue
        cx, cy, rx, ry = min(LOBOS, key=lambda l: ((x-l[0])/l[2])**2+((y-l[1])/l[3])**2)
        q, a = math.hypot((x-cx)/rx, (y-cy)/ry)*58, math.degrees(math.atan2(y-cy, x-cx)) % 360
        k = int(q+2*math.sin(a/9)); corte = int(a/23+k//7*1.7) % 5
        if k % 7 == 0 and corte: t.set(x, y, "C")
        elif k % 7 == 1 and corte in (1, 2) and (x+y) % 11: t.set(x, y, "R")
# placas de quitina: escamas que se sobrepõem em volta de cada lobo, com nervura
def escama(t, cx, cy, ang, a=13, b=9, rampa="CCeyO"):
    c, z = math.cos(math.radians(ang)), math.sin(math.radians(ang))
    for passo in (1, 0):
        for y in range(int(cy-16), int(cy+17)):
            for x in range(int(cx-16), int(cx+17)):
                dx, dy = x+.5-cx, y+.5-cy; u, w = dx*c+dy*z, -dx*z+dy*c   # u: para fora; w: ao longo da borda
                larg = b*(1-max(0, u/a)**2) if u > 0 else b
                if abs(w) < larg+passo and -6-passo < u < a+passo:
                    if passo: t.set(x, y, "A"); continue
                    l = -(dx+dy)/14
                    k = rampa[3] if l > .45 else rampa[2] if l > -.35 else rampa[1]
                    if abs(w) < 1 and u > -3: k = "A" if u < a-4 else "e"
                    elif 1 <= -w*(1 if c+z < 0 else -1) < 2.2 and u > -3 and u < a-3: k = rampa[4]
                    elif int(u+20) % 6 == 0: k = rampa[1]
                    t.set(x, y, k)
for cx, cy, rx, ry, angs in ((66, 70, 57, 58, (150, 168, 186, 204, 222, 240, 258, 276, 294)), (180, 64, 53, 46, (250, 272, 294, 316, 338, 0, 22)), (68, 142, 57, 40, (166, 146, 126, 108, 90, 72, 54))):
    for g in angs: escama(t, cx+(rx-6)*math.cos(math.radians(g)), cy+(ry-6)*math.sin(math.radians(g)), g)
# veias em brasa e nervos
for a, r in (([(98, 64), (120, 70), (134, 58), (156, 50)], 2.6), ([(112, 66), (118, 96), (108, 118), (98, 134)], 2.2), ([(118, 96), (136, 112), (158, 140)], 2.2), ([(134, 58), (140, 76)], 1.4), ([(196, 52), (212, 58), (218, 74)], 1.4)): t.tubo(a, r, BRASA)
for a in ([(176, 68), (176, 88)], [(188, 68), (198, 78), (208, 88)], [(164, 68), (150, 80), (142, 88)]): t.linha([(x+1, y+1) for x, y in a], "A"); t.linha(a, "T"); t.linha(a[-2:], "U")
# vãos: borda de osso; o da válvula é chapa aparafusada
def boca(x, y, w, h):
    t.vao(x, y, w, h, OSSO, "C", rebites=False)
    for a, b in ((x-3, y-3), (x+w+2, y-3), (x-3, y+h+2), (x+w+2, y+h+2)): t.bola(a, b, 4, 4, OSSO)
    for a in range(x+12, x+w-6, 14): t.bola(a, y-3, 2.4, 2.4, OSSO); t.bola(a, y+h+2, 2.4, 2.4, OSSO)
    for b in range(y+12, y+h-6, 14): t.bola(x-3, b, 2.4, 2.4, OSSO); t.bola(x+w+2, b, 2.4, 2.4, OSSO)
for v in ((32, 32, 64, 64), (160, 32, 32, 32), (32, 128, 64, 32)): boca(*v)
t.corpo(lambda x, y: cham(x, y, 146, 114, 216, 170, 6), ACO); t.vao(160, 128, 32, 32)
for r in (24, 17, 10): t.anel(64, 64, r, "r", "C"); t.anel(64, 65, r, "A", "C")
t.bola(64, 64, 4, 4, "AACrR")
t.anel(176, 48, 10, "r", "C"); t.anel(176, 48, 5, "A", "C"); t.box(175, 47, 176, 48, "T")
for x in range(40, 92, 9): t.linha([(x, 136), (x+3, 144), (x, 154)], "r", "C"); t.linha([(x+1, 136), (x+4, 144), (x+1, 154)], "A", "C")
t.anel(176, 144, 9, "D", "B"); t.anel(176, 144, 5, "A", "B")
# junta de aço por onde passa o cortador, parafusos, solda na carne
t.corpo(lambda x, y: cham(x, y, 140, 166, 212, 181, 4), FERRO, fino=True); t.box(145, 172, 207, 172, "A"); t.box(145, 173, 207, 173, "C"); t.box(145, 174, 207, 174, "O")
for x, y in ((150, 118), (208, 118), (150, 160), (208, 160), (143, 176), (205, 176), (228, 124), (228, 152)): t.rebite(x, y)
t.ranhuras(200, 212, 128, 154, 6)
t.solda([(143, 120), (143, 162)])
for x, y in ((141, 90), (176, 90), (208, 90)): t.terminal(x, y)
# corte grampeado, limo e manchas
t.linha([(116, 134), (122, 150), (119, 168)], "A"); t.linha([(117, 134), (123, 150), (120, 168)], "C")
for x, y in ((114, 140), (117, 148), (117, 156), (115, 163)): t.box(x, y, x+8, y, "J"); t.box(x, y+1, x+8, y+1, "A"); t.set(x, y+1, "H"); t.set(x+8, y+1, "H")
MUSGOS = [[".nM.", "nnMm", ".Mm."], ["Mn.", "nMM", ".Mm"], [".MnM", "MnMm", ".mM."]]
for x, y in ((24, 118), (34, 112), (100, 104), (124, 40), (150, 100), (226, 104), (218, 114), (98, 168), (22, 150), (130, 84), (204, 36), (150, 66), (124, 128), (90, 112), (60, 112)): t.carimbo(x, y, t.rnd.choice(MUSGOS), "rRCXyOE")
for a in ((36, 171, 1), (52, 169, 6), (84, 169, 8), (230, 140, 1)): t.escorre(*a, 3, "nM", "rRCyOE")
for a in ((166, 114, 1), (200, 164, 4), (154, 124, 9), (232, 128, 10)): t.escorre(*a, so="FDHJ")
t.ferrugem(((148, 134), (206, 122), (196, 116), (240, 150), (150, 150)), "FDHJ")
for x, y in ((128, 92), (70, 118), (222, 96), (132, 140), (20, 128), (152, 24)): t.bola(x, y, 2.6, 2.2, "CrRXO")
t.salva("o5")

# 17. Ventrículo de Combustão Viva
t = peca(2, 2, 5)
for a, r in (([(38, 18), (42, 9), (53, 7)], 5), ([(24, 16), (20, 6)], 3.5), ([(12, 22), (3, 18)], 4), ([(50, 40), (60, 44)], 4), ([(22, 52), (18, 60)], 3.5)): t.tubo(a, r, "CrRXO", anel=4)
t.bola(53, 7, 3, 3, "AACCr", False)
forma = lambda x, y: oval(x, y, 33, 35, 23, 22) or oval(x, y, 25, 28, 18, 17)
t.corpo(forma, "CrRXO", base=1)
for y in range(64):
    for x in range(64):
        if t.get(x, y) != "r" or not forma(x, y): continue
        q, a = math.hypot(x-34, y-34), math.degrees(math.atan2(y-34, x-34)) % 360
        k, corte = int(q+1.5*math.sin(a/14)), int(a/19) % 5
        if k % 4 == 0 and corte: t.set(x, y, "C")
        elif k % 4 == 1 and (x+y < 62 or corte == 2): t.set(x, y, "R")
for a, g in ((172, 1), (148, 1), (124, 1), (100, 1), (76, 1)):
    a = math.radians(a); escama_x, escama_y = 33+20*math.cos(a), 36+19*math.sin(a)
    t.bola(escama_x, escama_y, 7, 6, "CEeyO"); t.linha([(escama_x-4, escama_y+1), (escama_x+4, escama_y+1)], "C")
for a in ([(34, 34), (24, 24), (14, 22)], [(34, 34), (38, 22), (46, 18)], [(34, 34), (48, 32), (54, 26)], [(34, 34), (44, 46), (46, 54)], [(24, 24), (24, 15)]): t.tubo(a, 1.3, "rRIYY")
t.aro(34, 34, 9, 12, "eyLLW")
for r, c in ((8.4, "r"), (7, "R"), (5.2, "I"), (3.4, "Y"), (1.8, "L")): t.bola(34, 34, r, r, c*5, r > 8)
for a in range(0, 360, 60): t.linha([(34+8*math.cos(math.radians(a)), 34+8*math.sin(math.radians(a))), (34+5*math.cos(math.radians(a+12)), 34+5*math.sin(math.radians(a+12)))], "A", "rRI")
t.recorta(); t.salva("p17")

# 18. Glândula Bio-Voltaica
t = peca(1, 1)
for x, y, r in ((11, 11.5, 7.6), (21.5, 12, 7), (16, 21, 7.4)): t.bola(x, y, r, r, "mkKKU")
t.bola(16, 15.5, 6, 5.6, "sSTTU")
t.linha([(19, 11), (15, 15), (18, 16), (14, 20)], "W"); t.set(19, 11, "Y"); t.set(14, 20, "Y"); t.set(15, 15, "L")
for a in ([(5, 13), (9, 15)], [(27, 14), (23, 16)], [(16, 27), (15, 23)], [(9, 7), (12, 10)], [(23, 7), (20, 10)]): t.linha(a, "V", "kKUm"); t.set(a[0][0], a[0][1], "Q")
for x, y in ((8, 10), (24, 11), (12, 23)): t.set(x, y, "W"); 
t.recorta(); t.salva("p18")

# 19. Brânquia Exaustora Entupida
t = peca(2, 1, 4)
t.corpo(lambda x, y: oval(x, y, 32, 17, 28, 13) and y > 3, MUSGO)
for i in range(6):   # fendas em leque, com lamelas
    x0, x1, h = 17+i*6, 12+i*8, (15, 18, 19, 19, 18, 15)[i]
    for j in range(h):
        x, y = round(x0+(x1-x0)*j/h), 9+j; g = 1 if j in (0, h-1) else 2
        t.box(x-g-1, y, x+g+1, y, "A", "MnNmAH"); t.box(x-g, y, x+g, y, "r")
        if j % 2 and 0 < j < h-1: t.box(x-1, y, x+1, y, "X"); t.set(x+1, y, "R")
t.tubo([(5, 19), (10, 11), (20, 6.5), (32, 5.5), (44, 6.5), (54, 11), (59, 19)], 2.3, "eyLLW")
t.anel(29, 18, 2.6, "Y"); t.set(28, 15, "L")
for x, y, r in ((40, 11, [".ee.", "eCCe", "CCCC", ".CC."]), (45, 18, ["eCe.", "CCCe", ".CC."]), (10, 18, [".eC", "CCC", "eC."]), (21, 21, ["eC.", ".CC"]), (34, 23, ["CCe", ".C."])): t.carimbo(x, y, r)
for x, n in ((19, 2), (32, 3), (46, 2)): t.box(x, 26, x+1, 26+n, "n"); t.set(x, 26, "N")
t.recorta(); t.salva("p19")

# 20. Válvula de Alívio Improvisada
t = peca(1, 1)
t.bola(8, 9, 6, 6, "CrRXO"); t.bola(24, 23, 5.5, 5.5, "CrRXO"); t.bola(8, 24, 5, 4.6, "CrRRX")
t.corpo(lambda x, y: cham(x, y, 5, 4, 27, 27, 5), ACO, fino=True)
t.linha([(4, 21), (12, 28)], "A"); t.linha([(4, 20), (13, 28)], "J"); t.linha([(19, 3), (28, 11)], "J"); t.linha([(19, 4), (27, 12)], "A")
def roda(x, y):
    d = math.hypot(x-15.5, y-15.5)
    return "cubo" if d <= 3 else "aro" if 7 <= d <= 10 else "raio" if d < 7 and min(abs(x-15.5), abs(y-15.5)) < 1.2 else None
lig = {(x, y): roda(x, y) for x in range(32) for y in range(32) if roda(x, y)}
for x, y in lig:
    for i, j in ((1, 1), (0, 1), (1, 0), (-1, 0), (0, -1)):
        if (x+i, y+j) not in lig: t.set(x+i, y+j, "A")
for (x, y), q in lig.items():
    dx, dy = x-15.5, y-15.5; d = math.hypot(dx, dy) or 1; l = -(dx+dy)/d/1.414
    if q == "aro": s = l*(1 if d > 8.5 else -1)*.6+l*.5; c = "I" if s > .55 else "R" if s > -.45 else "r"
    elif q == "raio": c = "R" if (dx < 0 if abs(dx) < 1.2 else dy < 0) else "r"
    else: c = "J" if l > .5 and d > 1.4 else "H" if l > -.3 else "D"
    t.set(x, y, c)
t.box(15, 15, 16, 16, "A"); t.carimbo(8, 9, [".O", "O."])
t.carimbo(23, 5, ["GE", "E."], "HFDJ"); t.carimbo(6, 22, ["GE"], "HFDJ")
t.recorta(); t.salva("p20")
