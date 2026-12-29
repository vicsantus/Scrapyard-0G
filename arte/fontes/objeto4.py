# Drone Agrícola: pintura verde de estufa, carenagem redonda do rotor, terra e sementes, gambiarra pirata no tanque.
from tela import *
VERDE = "BmMnN"
t = Tela(256, 192, 21)
# bico semeador e cabeça com sensor, por trás do casco
t.corpo(lambda x, y: cham(x, y, 92, 168, 126, 189, 4), ACO)
for x in range(98, 122, 6): t.box(x, 180, x+2, 187, "A")
t.corpo(lambda x, y: cham(x, y, 214, 60, 251, 104, 9), ACO)
t.aro(239, 82, 7, 9.5, ACO); t.bola(239, 82, 6, 6, "ABsST"); t.box(236, 78, 237, 79, "W")
t.tubo([(222, 24), (240, 10)], 1.6, ACO); t.bola(242, 8.5, 3, 3, FERRO)
casco = lambda x, y: cham(x, y, 70, 14, 230, 178, 16) or oval(x, y, 48, 145, 35, 35)
t.corpo(casco, VERDE)
t.corpo(lambda x, y: oval(x, y, 19, 19, 13, 13) or oval(x, y, 64, 64, 57, 57), ACO)
for y in range(8, 121):   # faixa de perigo em volta do rotor
    for x in range(8, 121):
        r, a = math.hypot(x+.5-64, y+.5-64), math.degrees(math.atan2(y+.5-64, x+.5-64)) % 360
        if 46 <= r < 52 and abs((a+20) % 90-20) < 24: t.set(x, y, ("Y" if r > 47.5 else "y") if int(a/7) % 2 else "B", "F")
t.anel(64, 64, 45.4, "A", "F"); t.anel(64, 64, 52.6, "A", "F")
t.emenda(152, 18, 152, 174, "m", "n", "M"); t.emenda(90, 118, 150, 118, "m", "n", "M"); t.emenda(154, 86, 226, 86, "m", "n", "M")
# placa solar
t.box(122, 22, 147, 81, "A"); t.box(123, 23, 146, 80, "H")
for j in range(6):
    for i in range(2):
        x, y = 124+i*12, 24+j*9+(j > 2)*1
        t.box(x, y, x+10, y+8, "s"); t.box(x, y, x+10, y, "S"); t.linha([(x+2, y+7), (x+7, y+2)], "S"); t.box(x+5, y+1, x+5, y+7, "B")
t.linha([(126, 77), (133, 64), (131, 58), (138, 49)], "A"); t.linha([(133, 64), (142, 60)], "A")
for v in ((32, 32, 64, 64), (160, 32, 32, 32), (32, 128, 32, 32), (160, 96, 32, 64)): t.vao(*v)
t.anel(64, 64, 25, "D", "B"); t.anel(64, 64, 24, "A", "B"); t.bola(64, 64, 6, 6, "ABDFH"); t.box(62, 62, 65, 65, "A")
for a in (0, 90, 180, 270): x, y = 64+17*math.cos(math.radians(a+45)), 64+17*math.sin(math.radians(a+45)); t.bola(x, y, 2, 2, "ABDFH")
t.anel(176.5, 48.5, 10, "D", "B"); t.anel(176.5, 48.5, 5, "v", "B")
for x, y in ((166, 48), (186, 48)): t.box(x, y, x+1, y+1, "V")
for i in range(5): t.linha([(40+i*4, 156), (42+i*4, 142+abs(i-2)*3)], "m" if i % 2 else "D", "B")
for y in (104, 124, 146): t.box(164, y, 188, y+2, "A", "B"); t.box(164, y+3, 188, y+3, "D", "B")
# respiros, escotilha da semente e pictograma
t.respiro(196, 20, 3, 6)
t.box(96, 126, 126, 160, "A"); t.box(97, 127, 125, 159, "J"); t.box(98, 128, 124, 158, "m")
t.carimbo(102, 131, ["......WWW..", ".WWW.WWWWW.", "WWWWWWWWWW.", "WWWWWWWWW..", ".WWWWWW....", "...WWW.....", "....WW.....", "....WW.....", "....WW.....", "...WWWW....", "..WWWWWW..."])
for x in range(101, 122, 5): t.box(x, 148, x+2, 155, "A")
t.furo(19, 19); t.furo(109, 109); t.furo(208, 48)
for y in (93, 128, 163): t.terminal(141, y)
t.aro(211, 128, 9, 12, ACO); t.bola(211, 128, 8, 8, "ABBDF"); t.box(209, 126, 212, 129, "A")
t.tubo([(199, 128), (195, 128)], 2.5, COBRE)
# remendos e sujeira de estufa
t.chapa(200, 150, 26, 18); t.carimbo(208, 156, ["EE..", ".EEE", "..EE"], "G")
t.chapa(72, 160, 18, 12, ACO)
for a in ((38, 103, 10), (80, 103, 8), (165, 71, 10), (184, 71, 7), (170, 167, 9), (40, 167, 8), (207, 56, 12), (108, 117, 1), (17, 27, 5, 2)): t.escorre(*a, so="MnFDHm")
TERRA = [["..ee..", ".eCCe.", "eCCCCe", ".eee.."], ["ee....", "eCCe..", ".eCCe.", "...ee."], [".eee", "eCCe", ".ee."]]
for x, y in ((74, 170), (24, 164), (56, 172), (130, 170), (160, 172), (200, 172), (222, 160), (88, 122), (148, 178), (76, 122), (18, 130), (112, 170)): t.carimbo(x, y, t.rnd.choice(TERRA), "MnmBFDH")
for x, y in ((92, 172), (101, 168), (134, 150), (196, 90), (203, 110), (69, 176), (28, 118), (222, 100), (132, 104), (156, 90)): t.carimbo(x, y, ["Ly", "y."], "MnmFD")
t.ferrugem(((14, 60), (60, 10), (100, 30), (86, 112), (222, 30), (196, 84), (150, 16), (216, 98), (76, 132)), "MnFDH")
for x, y, n in ((90, 15, 7), (160, 15, 10), (200, 15, 5)): t.box(x, y, x+n, y, "L", "N")
t.riscos(((198, 76, 8), (128, 112, 9), (100, 174, 1), (72, 152, 5)), "M", "n", "m")
for x, y in ((62, 9), (10, 62), (114, 62), (62, 114), (156, 20), (220, 74), (156, 168), (222, 112), (132, 86), (88, 92+30), (18, 146)): t.rebite(x, y)
t.salva("o4")

# 13. Rotor de Levitação Descalibrado
t = peca(2, 2, 2)
t.aro(32, 32, 23.5, 28, ACO)
for x, y in ((31, 3), (31, 57), (3, 31), (57, 31)): t.carimbo(x, y, ["YY", "YY", "yy"], "HJFDB")
for y in range(64):
    for x in range(64):
        dx, dy = x+.5-32, y+.5-32; r = math.hypot(dx, dy)
        if not 5 < r < 22: continue
        for i in range(4):
            meio = i*90+25+(max(0, r-12)*2.6 if i == 1 else 0)-r*1.1   # a segunda pá está empenada
            g = (math.degrees(math.atan2(dy, dx))-meio+180) % 360-180; lado = math.radians(g)*r
            if abs(lado) < 5.6: t.set(x, y, "A")
            if abs(lado) < 4.6 and r < 21: t.set(x, y, ("Y" if lado < 1 else "y") if r > 17.5 else "J" if lado < -2.6 else "H" if lado < .4 else "F" if lado < 2.6 else "D")
t.bola(32, 32, 6.5, 6.5, ACO); t.bola(32, 32, 2.6, 2.6, FERRO); t.set(31, 31, "A"); t.set(32, 32, "A")
t.carimbo(46, 11, ["A..", ".A.", ".AA", "..A"], "HJFD"); t.carimbo(10, 44, ["GE", ".E"], "HJFD"); t.carimbo(20, 6, ["GEE", ".E."], "HJFD"); t.carimbo(50, 48, ["EG", "E."], "HJFDB")
t.recorta(); t.salva("p13")

# 14. Lâmpada UV de Cultivo
t = peca(1, 1)
t.corpo(lambda x, y: cham(x, y, 3, 3, 28, 28, 8), ACO, fino=True)
t.bola(15.5, 15.5, 10, 10, "yyyYY")
for r, c in ((8.6, "v"), (7.4, "V"), (5, "Q"), (2.6, "W")): t.bola(15.5, 15.5, r, r, c*5, r > 8)
for a in range(30, 390, 60):
    q = lambda r: (15+r*math.cos(math.radians(a)), 15+r*math.sin(math.radians(a)))
    t.linha([q(3), q(8)], "v" if a < 180 else "Q", "VQ")
t.carimbo(11, 9, ["WW", "W."])
for x, y in ((5, 12), (25, 12), (12, 4), (18, 26)): t.carimbo(x, y, ["J", "A"])
t.recorta(); t.salva("p14")

# 15. Bulbo de Esporos Simbióticos
t = peca(1, 1)
t.bola(16, 18.5, 11.5, 9.5, "MeyYL")
for x0, k in ((8, -4), (12, -2), (16, 0), (20, 2), (24, 4)): t.linha([(16+(x0-16)//2, 10), (x0+k//2, 18), (16+(x0-16)*2//3, 27)], "e" if x0 != 8 else "y", "yYLM")
for x, y in ((12, 21), (18, 16), (20, 23), (14, 14)): t.box(x, y, x+1, y+1, "G"); t.set(x, y, "O")
for a in ([(16, 9), (9, 11), (5, 15)], [(16, 9), (23, 11), (27, 15)], [(16, 9), (13, 13)], [(16, 9), (19, 13)]): t.tubo(a, 1.4, "mMMnN")
t.tubo([(16, 9), (15, 5), (18, 4)], 1.5, "mMMnN")
t.carimbo(10, 15, ["LL", "L."]); t.box(15, 27, 16, 28, "Y")
t.recorta(); t.salva("p15")

# 16. Tanque de Spray Adulterado
t = peca(1, 2, 3)
t.cilindro(13, 5, 18, 13, ACO, False); t.box(10, 4, 21, 6, "A"); t.box(11, 4, 20, 5, "Y"); t.box(11, 5, 20, 5, "y")
t.cilindro(6, 14, 25, 57, FERRO, False)
t.box(6, 14, 6, 15, "."); t.box(25, 14, 25, 15, "."); t.box(5, 13, 6, 14, "."); t.box(25, 13, 26, 14, "."); t.box(6, 56, 25, 58, "D"); t.box(6, 56, 25, 56, "F")
for y in (20, 22, 41, 43): t.linha([(5, y), (26, y+2)], "A"); t.linha([(5, y-1), (26, y+1)], "J" if y in (20, 41) else "H")
t.carimbo(24, 21, ["HJ", ".H", "HJ"]); t.carimbo(4, 41, ["JH", "H.", "JH"])
t.chapa(12, 26, 12, 12, ACO); t.carimbo(15, 29, ["Y...Y", ".Y.Y.", "..Y..", ".Y.Y.", "Y...Y"])
t.solda([(8, 49), (23, 49)])
for x, y in ((8, 17), (19, 46), (9, 36), (20, 53)): t.carimbo(x, y, t.rnd.choice(MANCHAS[2:]), "GOEC")
for x, n in ((14, 6), (17, 4), (20, 5)): t.box(x, 14, x, 14+n, "y"); t.set(x, 14, "Y")
t.recorta(); t.salva("p16")
