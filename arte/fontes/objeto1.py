# Pistola. As 4 peças vieram do PixelLab e já estavam aprovadas: aqui só o chassi.
from tela import *
t = Tela(256, 192, 5)
corpo = lambda x, y: cham(x, y, 12, 8, 236, 92, 8) or cham(x, y, 8, 58, 98, 122, 9) or cham(x, y, 130, 70, 222, 180, 9)
boca = lambda x, y: cham(x, y, 232, 26, 251, 70, 4)
# boca do cano, por trás do corpo
t.cilindro(233, 27, 250, 69, ACO)
for x in (238, 239, 245, 246): t.box(x, 27, x, 69, "B" if x % 2 == 0 else "A")
for y in range(20, 76):
    for x in range(228, 256):
        if not boca(x, y): t.set(x, y, ".")
        elif any(not boca(x+i, y+j) for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))): t.set(x, y, "A")
for y in range(36, 59): t.set(249, y, "r" if y in (36, 37, 57, 58) else "R" if y in (38, 39, 55, 56) else "I" if y < 44 or y > 50 else "Y")
for y in range(40, 55): t.set(248, y, "r" if y in (40, 41, 53, 54) else "R")
t.corpo(corpo, ACO)
t.emenda(12, 74, 97, 74); t.emenda(148, 12, 148, 69); t.emenda(134, 88, 218, 88); t.emenda(80, 12, 80, 73)
t.box(12, 76, 94, 118, "D", "F"); t.box(13, 76, 93, 76, "H", "D")   # a aba de baixo é outra chapa
for v in ((32, 32, 32, 32), (96, 32, 32, 32), (160, 32, 64, 32), (160, 96, 32, 64)): t.vao(*v)
# o encaixe de cada peça, no fundo do vão
for y in (40, 56): t.box(38, y, 59, y, "D", "B"); t.box(38, y+1, 59, y+1, "A", "B")
t.box(44, 44, 53, 53, "A"); t.box(45, 45, 53, 53, "D"); t.box(46, 46, 51, 51, "A")
t.anel(112.5, 48.5, 9, "D", "B"); t.anel(112.5, 48.5, 4, "s", "B")
for x, y in ((112, 38), (121, 54), (103, 54)): t.box(x, y, x+1, y+1, "S")
for x in (174, 208): t.box(x, 36, x, 63, "D", "B"); t.box(x+1, 36, x+1, 63, "A", "B")
t.box(178, 47, 205, 48, "D", "B"); t.box(178, 49, 205, 49, "A", "B")
for y in range(106, 156, 8): t.box(166, y, 187, y, "D", "B"); t.box(166, y+1, 187, y+1, "A", "B")
t.box(174, 102, 179, 157, "A", "BD"); t.box(175, 102, 175, 157, "D", "A")
for a in ([(70, 48), (91, 48)], [(134, 48), (155, 48)], [(169, 71), (169, 89)]): t.tubo(a, 3, ACO, anel=4)
t.faixa(24, 15, 72, 21)
for x, y, r in ((40, 18, ["FF.", "FFF", ".F."]), (56, 15, ["FFFF", ".FF."]), (66, 19, [".FF", "FFF"]), (27, 20, ["FF"])): t.carimbo(x, y, r)
t.respiro(90, 14, 8)
t.box(158, 18, 226, 18, "A"); t.box(158, 19, 226, 19, "B"); t.box(158, 20, 226, 20, "H")   # junta por onde passa o cortador
t.furo(112, 83); t.furo(144, 115); t.furo(208, 144)
for x, y in ((16, 96), (48, 96), (80, 109)): t.terminal(x, y)
t.chapa(180, 72, 34, 15); t.carimbo(190, 77, ["EE....E", "EEE..EE", ".EE...."], "G"); t.carimbo(200, 80, ["..EE", "EEEE", ".EE."], "G")
t.chapa(56, 79, 30, 17, MUSGO); t.carimbo(66, 85, ["GG..", "EGG.", ".EE."], "M"); t.carimbo(74, 81, ["FF.", "HFF", ".F."], "M")
# fita azul enrolada num cano solto
t.tubo([(18, 110), (62, 110)], 3, FERRO)
for i in range(26, 54):
    for y in range(105, 116):
        k = (i+(y-105)//2) % 7
        t.set(i, y, "A" if y in (105, 115) else "s" if k == 0 or y > 112 else "T" if y in (106, 107) and k != 6 else "S")
t.box(25, 106, 25, 114, "A"); t.box(54, 106, 54, 114, "A")
t.ranhuras(136, 151, 126, 168); t.ranhuras(202, 215, 98, 128)
for a in ((38, 71, 9), (58, 71, 6), (98, 71, 8), (121, 71, 11, 2), (143, 122, 9), (206, 151, 12), (190, 167, 8), (164, 167, 6, 2), (228, 71, 10), (86, 97, 9, 2)): t.escorre(*a)
t.ferrugem(((14, 62), (225, 14), (216, 170), (134, 172), (76, 27), (12, 112), (229, 80), (150, 60), (226, 60), (100, 86), (134, 90), (212, 90), (18, 24), (150, 174)))
for y in range(28, 70):   # fuligem perto da boca
    n = [3, 5, 8, 6, 9, 7, 4, 6, 3, 2][(y//2) % 10]+(2 if 40 < y < 56 else 0)
    for i in range(n): t.set(235-i, y, "B" if i < n-2 else "C", "FDHJ")
for x, y, n in ((100, 9, 6), (180, 9, 9), (30, 9, 5), (206, 9, 4)): t.box(x, y, x+n, y, "W", "J")
for x, y, n in ((13, 34, 5), (131, 130, 6), (9, 84, 4)): t.box(x, y, x, y+n, "W", "J")
t.riscos(((20, 56, 6), (136, 64, 8), (196, 172, 9), (72, 68, 6)))
for x, y in ((16, 80), (88, 114), (136, 76), (214, 76), (136, 166), (213, 166), (140, 24), (76, 60)): t.rebite(x, y)
t.salva("o1")
