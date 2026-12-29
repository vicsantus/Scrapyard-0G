# Cofre de Bordo: obsidiana com aro de bronze, canais de ouro, zinabre, e um grampo alienígena segurando o Selo.
from tela import *
PEDRA = "ABDFH"
RUNAS = [["Y.Y", "YYY", ".Y.", ".Y.", "YYY"], ["YYY", "Y..", "YYY", "..Y", "YYY"], [".Y.", "Y.Y", ".Y.", "Y.Y", ".Y."], ["Y..", "YY.", "Y.Y", "YY.", "Y.."], ["YYY", ".Y.", "Y.Y", "Y.Y", "YYY"], ["..Y", ".YY", "Y.Y", ".YY", "..Y"], ["Y.Y", ".Y.", "YYY", ".Y.", "Y.Y"]]
ZINABRE = [[".kK.", "kKKk", ".kk."], ["Kk..", "kKKk", "..kk"], [".kk", "kKK", "kk."], ["kK", ".k"]]
def runa(t, x, y, i, c="Y", s="A"):
    for j, l in enumerate(RUNAS[i % 7]):
        for k, q in enumerate(l):
            if q == "Y": t.set(x+k+1, y+j+1, s); t.set(x+k, y+j, c)
def canal(t, pts):
    """Canal de ouro embutido na pedra."""
    for d, c in ((-1, "A"), (1, "e")): t.linha([(x+(d if abs(pts[1][0]-pts[0][0]) < 2 else 0), y+d) for x, y in pts], c, "BDFH")
    t.linha(pts, "y", "ABDFHe"); t.linha([(x, y) for x, y in pts], "Y", "y")
    for x, y in pts[1:-1]: t.box(x-1, y-1, x+1, y+1, "y"); t.set(x, y, "L")
t = Tela(256, 192, 41)
t.corpo(lambda x, y: cham(x, y, 4, 4, 251, 189, 17), BRONZE)
for i, x in enumerate(range(28, 232, 12)): t.box(x, 8, x+5, 9, "e", "y"); t.box(x, 10, x+5, 10, "Y", "y")
t.corpo(lambda x, y: cham(x, y, 11, 12, 244, 181, 13), PEDRA)
# veios da pedra
for a in ([(16, 124), (24, 132), (22, 150)], [(112, 100), (124, 104), (140, 98)], [(220, 20), (232, 34), (238, 60)], [(106, 172), (124, 166), (150, 174)], [(236, 120), (240, 140)], [(130, 16), (138, 26), (150, 24)]): t.linha(a, "F", "D"); t.linha([(x+1, y+1) for x, y in a], "B", "D")
# anéis em volta do Núcleo
t.aro(176, 48, 31, 34, BRONZE); t.anel(176, 48, 27, "B", "D", .9)
for i in range(12):
    a = math.radians(i*30); t.box(int(176+27*math.cos(a))-1, int(48+27*math.sin(a))-1, int(176+27*math.cos(a)), int(48+27*math.sin(a)), "Y" if i % 3 == 0 else "e", "BD")
canal(t, [(142, 48), (134, 48), (134, 30), (103, 30)]); canal(t, [(142, 54), (128, 54), (128, 100), (64, 100), (64, 122)]); canal(t, [(176, 82), (176, 92)]); canal(t, [(210, 48), (226, 48), (226, 90)])
# grampo alienígena
t.corpo(lambda x, y: cham(x, y, 148, 85, 238, 163, 12), CERAMICA)
for a in ([(153, 100), (153, 148), (163, 158)], [(233, 100), (233, 148), (223, 158)], [(168, 137), (180, 137)], [(204, 137), (216, 137)]): t.linha([(x+1, y) for x, y in a], "F"); t.linha(a, "T")
for v in ((32, 32, 64, 64), (160, 32, 32, 32), (32, 128, 64, 64)): t.vao(*v, BRONZE)
t.vao(160, 96, 64, 32, "DFHJU")
# fundos
def hexa(cx, cy, r): return [(cx-r, cy), (cx-r//2, cy-int(r*.87)), (cx+r//2, cy-int(r*.87)), (cx+r, cy), (cx+r//2, cy+int(r*.87)), (cx-r//2, cy+int(r*.87)), (cx-r, cy)]
for r in (26, 18, 9): t.linha(hexa(64, 66, r), "D", "B"); t.linha([(x, y+1) for x, y in hexa(64, 66, r)], "A", "B")
runa(t, 62, 63, 2, "e")
for r in (24, 16, 8): t.anel(64, 160, r, "e", "B"); t.anel(64, 161, r, "A", "B")
t.box(63, 157, 65, 164, "A")
for r, c in ((12, "C"), (8, "e"), (4, "y")): t.anel(176.5, 49, r, c, "B")
for x in (172, 211): t.anel(x+.5, 113, 7, "s", "B"); t.box(x, 112, x+1, 113, "S")
t.box(184, 112, 200, 112, "D", "B"); t.box(184, 113, 200, 113, "A", "B")
# pinos de pressão, parafuso trilobado
for x, y in ((19, 19), (109, 19), (19, 109), (109, 109)): t.bola(x+.5, y+.5, 9, 9, BRONZE); t.furo(x, y, BRONZE)
t.furo(192, 147, CERAMICA)
# selo da dinastia e lacre de cera
t.bola(116, 77, 11, 11, BRONZE); t.anel(116, 77, 8, "e"); 
for i in range(8): a = math.radians(i*45); t.linha([(116, 77), (int(116+6*math.cos(a)), int(77+6*math.sin(a)))], "C")
t.bola(116, 77, 2.4, 2.4, "ekKKU")
t.box(104, 141, 146, 146, "A"); t.box(104, 142, 146, 145, "y"); t.box(104, 142, 146, 142, "Y"); t.box(104, 145, 146, 145, "e")
t.bola(125, 144, 9, 8.5, "ArrRI"); t.bola(118, 150, 3, 3.6, "ArrRI", False); t.anel(125, 144, 5.5, "r"); runa(t, 124, 142, 0, "I", "r")
for i, x in enumerate(range(108, 150, 7)): runa(t, x, 124, i)
for i, x in enumerate(range(108, 236, 8)): runa(t, x, 171, i+3)
for i, y in enumerate(range(36, 92, 9)): runa(t, 17, y, i+1)
for i, y in enumerate(range(74, 84, 9)): runa(t, 238, y, i+5)
# zinabre, geada no grampo, neve de radiação
for x, y in ((8, 40), (7, 90), (40, 6), (120, 7), (200, 6), (244, 60), (246, 130), (200, 184), (110, 185), (8, 160), (26, 26), (99, 98), (98, 30), (154, 66), (196, 22), (206, 70), (143, 34), (28, 122), (99, 134), (24, 60), (16, 26), (114, 24), (102, 114)): t.carimbo(x, y, t.rnd.choice(ZINABRE), "CeyYLDBFH")
for a in ((36, 104, 7), (90, 104, 9), (150, 26, 8), (244, 100, 16)): t.escorre(*a, 3, "Kk", "CeyYDBF")
GELO = [[".TU.", "UWUT", ".UT."], ["U..", "WU.", "UWT", ".T."], ["TU", "UW", ".T"]]
for x, y in ((153, 92), (164, 88), (180, 90), (200, 88), (216, 90), (228, 94), (152, 112), (229, 116), (158, 132), (176, 133), (206, 134), (222, 130), (150, 150), (232, 146), (170, 158), (214, 158)): t.carimbo(x, y, t.rnd.choice(GELO))
for x, n in ((172, 6), (190, 4), (210, 8)): t.box(x, 134, x+1, 134+n//2, "U"); t.box(x, 134+n//2, x, 134+n, "T")
for x, y in ((106, 48), (112, 56), (140, 78), (120, 92), (146, 70), (206, 80), (24, 100), (138, 112)): t.set(x, y, "K", "D")
for x in range(256):   # o vão da Fechadura encosta na borda de baixo
    for y in (190, 191): t.set(x, y, ".")
    if t.get(x, 188) != ".": t.set(x, 189, "A")
t.box(33, 187, 95, 187, "y"); t.box(33, 188, 95, 188, "e")
t.salva("o6")

# 21. Placa de Obsidiana Densa
t = peca(2, 2, 6)
hx = lambda x, y, r=28.5: abs(x+.5-32)*.866+abs(y+.5-32)*.5 <= r*.93 and abs(y+.5-32) <= r
t.corpo(hx, PEDRA, base=1)
for y in range(6, 58):   # brilho de vidro na diagonal
    for x in range(6, 58):
        if 50 <= x+y < 57 or 59 <= x+y < 61: t.set(x, y, "D", "B")
for r, c in ((22, "y"), (13, "y")):
    p = [(32+r*1.07*math.cos(math.radians(a)), 32+r*1.07*math.sin(math.radians(a))) for a in range(0, 420, 60)]
    t.linha([(x+1, y+1) for x, y in p], "A"); t.linha(p, c)
    for x, y in p[2:5]: t.set(round(x), round(y), "Y")
for i in range(6):
    a = math.radians(i*60+30); runa(t, int(31+16.5*math.cos(a)), int(30+16.5*math.sin(a)), i)
t.bola(32, 32, 7, 7, "CeyYL"); t.bola(32, 32, 3.6, 3.6, "AABDF")
for i in range(8): a = math.radians(i*45+22); t.set(32+5.4*math.cos(a), 32+5.4*math.sin(a), "C")
for x, y, r in ((9, 22, [".kK..", "kKKUk", "kKKk.", ".kk.."]), (40, 47, ["..kKk", ".kKKk", "kKUk.", ".kk.."]), (44, 11, ["kKk.", "KKKk", ".kk."]), (17, 44, ["kK", "Kk", "k."]), (24, 8, ["kKk", ".k."])): t.carimbo(x, y, r, "ABDFHyY")
t.linha([(38, 20), (43, 25), (42, 30)], "F", "B"); t.linha([(14, 36), (20, 40)], "F", "B"); t.box(20, 12, 28, 12, "H", "BDF")
t.recorta(); t.salva("p21")

# 22. Fechadura Harmônica de Bronze
t = peca(2, 2, 8)
for a in (45, 135, 225, 315): t.bola(32+25*math.cos(math.radians(a)), 32+25*math.sin(math.radians(a)), 5, 5, BRONZE); t.bola(32+25*math.cos(math.radians(a)), 32+25*math.sin(math.radians(a)), 1.6, 1.6, "ABDFH")
t.bola(32, 32, 27.5, 27.5, "eeyyy")
for r0, r1, k, giro in ((22, 27, 12, 0), (14, 19, 8, 17), (7, 11, 6, 40)):
    t.aro(32, 32, r0, r1, BRONZE)
    for i in range(k):
        a = math.radians(i*360/k+giro); m = (r0+r1)/2; x, y = 32+m*math.cos(a), 32+m*math.sin(a)
        t.box(int(x)-1, int(y)-1, int(x), int(y), "C"); t.set(int(x), int(y), "K" if i % 4 == 1 else "e")
    a = math.radians(giro-70)
    for r in range(r0, r1+1): x, y = 32+r*math.cos(a), 32+r*math.sin(a); t.box(int(x)-1, int(y), int(x)+1, int(y), "A"); t.set(int(x), int(y), "L")
t.bola(32, 32, 5.5, 5.5, "ABDFH"); t.bola(32, 31, 1.8, 1.8, "AAAAA", False); t.box(31, 32, 32, 35, "A")
for x, y in ((8, 24), (14, 47), (48, 14), (50, 40), (26, 56), (22, 18), (38, 44)): t.carimbo(x, y, t.rnd.choice(ZINABRE), "CeyYL")
t.recorta(); t.salva("p22")

# 23. Núcleo Isótopo Precursor
t = peca(1, 1)
t.aro(16, 16, 10.6, 12.6, BRONZE)
for a in (0, 90, 180, 270):
    c, s = round(math.cos(math.radians(a))), round(math.sin(math.radians(a)))
    t.tubo([(16+13*c, 16+13*s), (16+8*c, 16+8*s)], 2, BRONZE)
for r, c in ((9, "R"), (8, "I"), (6.4, "Y"), (4.4, "L"), (2.2, "W")): t.bola(16-(9-r)*.2, 16-(9-r)*.2, r, r, c*5, r == 9)
for p in ([(9, 20), (12, 18), (11, 22)], [(21, 10), (19, 13), (22, 14)]): t.linha(p, "U")
t.linha([(14, 23), (18, 22), (21, 20)], "I"); t.linha([(9, 13), (12, 10)], "L")
for x, y in ((6, 6), (25, 7), (25, 25), (7, 24)): t.box(x, y, x+1, y+1, "K" if x == y or x > 20 and y > 20 else "k")
t.recorta(); t.salva("p23")

# 24. Selo Criostático de Contenção
t = peca(2, 1, 7)
def capsula(x, y, r): return math.hypot(max(0, abs(x+.5-32)-(29-13)), y+.5-16) <= r
t.corpo(lambda x, y: capsula(x, y, 12.8), CERAMICA)
for y in range(32):
    for x in range(64):
        if capsula(x, y, 6.6): t.set(x, y, "A")
        if capsula(x, y, 5.4): t.set(x, y, "B" if y > 13 else "A")
        if capsula(x, y, 8.4) and not capsula(x, y, 7.4): t.set(x, y, "T" if (x//5) % 3 else "S")
for a in (90, 210, 330): t.bola(32+7*math.cos(math.radians(a)), 16-7*math.sin(math.radians(a)), 4.4, 4.4, CERAMICA)
t.bola(32, 16, 5, 5, "ABDFH"); t.bola(32, 16, 2.4, 2.4, CIANO)
for x in (9, 53): t.box(x, 13, x+1, 18, "F"); t.box(x, 13, x, 18, "D")
t.linha([(20, 6), (24, 9)], "H"); t.linha([(44, 25), (40, 22)], "H")
for x, y in ((5, 9), (12, 4), (24, 3), (42, 4), (54, 7), (57, 17), (50, 24), (36, 25), (22, 25), (8, 21)): t.carimbo(x, y, t.rnd.choice(GELO), "FHJWDTS")
for x in (17, 45): t.box(x, 27, x+1, 28, "T")
t.recorta(); t.salva("p24")
