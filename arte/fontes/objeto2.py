# Rádio Mudo de Socorro: casco naval azul, encharcado, com remendo pirata.
from tela import *
AZUL = "ABsSH"
t = Tela(256, 192, 8)
t.tubo([(72, 17), (72, 6), (152, 6), (152, 17)], 3, ACO)   # alça
corpo = lambda x, y: cham(x, y, 7, 13, 247, 187, 11)
t.corpo(corpo, AZUL)
for e in ((84, 18, 84, 182), (148, 18, 148, 100), (150, 136, 242, 136)): t.emenda(*e, claro="S", so="s")
# faixa laranja de resgate
for y in range(100, 110):
    for x in range(9, 246):
        if t.get(x, y) in "sSBH": t.set(x, y, "O" if y == 100 else "E" if y == 109 else "G")
for v in ((32, 64, 32, 64), (96, 32, 32, 32), (96, 128, 32, 32), (160, 64, 64, 64)): t.vao(*v)
t.box(46, 70, 49, 122, "A", "B"); t.box(47, 70, 47, 122, "D")
for y in range(76, 122, 9): t.box(38, y, 58, y, "D", "B")
t.anel(112, 48, 10, "e", "B"); t.anel(112, 48, 6, "D", "B"); t.box(110, 46, 113, 49, "A")
for x, y in ((104, 136), (120, 136), (104, 152), (120, 152)): t.box(x-1, y-1, x+1, y+1, "D", "B"); t.set(x, y, "T")
t.linha([(105, 144), (119, 144)], "s", "B"); t.linha([(112, 137), (112, 151)], "s", "B")
t.anel(192, 96, 24, "D", "B"); t.anel(192, 96, 20, "A", "B"); t.anel(192, 96, 12, "D", "B")
for x in (170, 212): t.box(x, 72, x+1, 120, "D", "B")
# dial apagado
t.box(152, 18, 234, 36, "A"); t.box(153, 19, 233, 35, "D"); t.box(154, 20, 232, 34, "B"); t.box(153, 35, 233, 35, "H")
for i, x in enumerate(range(158, 230, 4)): t.box(x, 23, x, 29 if i % 4 == 0 else 26, "y" if i % 4 == 0 else "e")
t.box(199, 21, 199, 33, "R"); t.box(200, 21, 200, 33, "A"); t.riscos(((160, 33, 6), (218, 30, 5)), "B", "D", "B")
# junta torta por onde passa o cortador
for a in ([(156, 53), (160, 51), (182, 42), (202, 54), (224, 45), (228, 45)],):
    t.linha([(x, y+1) for x, y in a], "S", "s"); t.linha(a, "A"); t.linha([(x, y-1) for x, y in a], "A")
# botões giratórios
for x, y, k in ((78, 48, (1, -1)), (78, 78, (-1, 0))):
    t.bola(x, y, 7, 7, ACO); t.bola(x, y, 4, 4, GRAFITE, False)
    for i in range(1, 6): t.set(x+k[0]*i, y+k[1]*i, "W")
# luzes apagadas e pictograma
for i, x in enumerate(range(98, 128, 8)): t.box(x, 80, x+4, 84, "A"); t.box(x+1, 81, x+3, 83, "r" if i == 0 else "m" if i < 3 else "e"); t.set(x+1, 81, "R" if i == 0 else "M" if i < 3 else "y")
t.carimbo(15, 24, ["JJJJJJJJJJJJJJ", "JBBBBBBBBBBBBJ", "JBBBBBBBBWBBBJ", "JBBBBBWBBBWBBJ", "JBBBBBBWBBWBBJ", "JBWWBBBWBBWBBJ", "JBWWBBBWBBWBBJ", "JBBBBBBWBBWBBJ", "JBBBBBWBBBWBBJ", "JBBBBBBBBWBBBJ", "JBBBBBBBBBBBBJ", "JJJJJJJJJJJJJJ"])
# alto-falante
for j, y in enumerate(range(144, 180, 6)):
    for x in range(160+(j % 2)*3, 236, 6): t.box(x, y, x+2, y+2, "A"); t.box(x+1, y+3, x+2, y+3, "S", "s")
t.furo(48, 45); t.furo(48, 147)
for x, y in ((80, 102), (112, 102), (144, 109)): t.terminal(x, y)
t.chapa(16, 160, 40, 17); t.carimbo(28, 165, ["EE...", "EEEE.", ".EEE."], "G")
t.chapa(133, 158, 14, 22, ACO)
# umidade: limo nas juntas, sal e água escorrendo
for a in ((40, 135, 14), (58, 135, 9), (104, 165, 16), (122, 165, 10), (166, 133, 8), (206, 133, 9), (228, 110, 12), (14, 110, 18), (100, 69, 8)): t.escorre(*a, 3, "ST", "sBAFDG")
LIMO = [[".MM..", "MnMm.", "mMMMm", ".mm.."], ["mM...", "MMnM.", ".mMMm"], [".mMm", "MMnM", "mMm."]]
for x, y in ((9, 150), (12, 176), (62, 178), (88, 176), (140, 182), (232, 176), (238, 120), (150, 130), (64, 134), (90, 160), (228, 58), (30, 134)): t.carimbo(x, y, t.rnd.choice(LIMO), "sSBGE")
t.ferrugem(((10, 60), (86, 20), (236, 24), (140, 70), (70, 180), (128, 20), (240, 90), (76, 112)), "sSH")
for x, y, n in ((30, 14, 8), (120, 14, 6), (190, 14, 10)): t.box(x, y, x+n, y, "J", "H")
for x, y in ((14, 44), (14, 88), (238, 44), (238, 164), (92, 90), (138, 120), (138, 24), (92, 118), (64, 24)): t.rebite(x, y)
t.salva("o2")

# 5. Antena Espiral Oxigenada
t = peca(1, 2)
t.cilindro(14, 9, 17, 50, ACO, False); t.bola(16, 7, 3.5, 3.5, ACO)
for y in range(13, 46, 7): t.tubo([(7, y), (24, y+4)], 1.6, "DFHJW")
t.corpo(lambda x, y: cham(x, y, 5, 48, 26, 60, 3), ACO, fino=True); t.box(9, 57, 22, 57, "D")
t.carimbo(8, 51, ["JH", "HA"]); t.carimbo(22, 51, ["JH", "HA"]); t.box(14, 51, 17, 54, "A"); t.set(15, 52, "Y"); t.set(16, 52, "y"); t.set(15, 53, "y"); t.set(16, 53, "y")
for x, y in ((14, 20), (15, 35), (20, 23), (9, 28), (21, 44), (6, 55), (24, 50)): t.carimbo(x, y, ["GE", ".E"], "DFHJWB")
for x, y in ((8, 14), (22, 31), (16, 27)): t.carimbo(x, y, ["Kk"], "DFHJWB")
t.recorta(); t.salva("p05")

# 6. Válvula de Áudio Ressonante
t = peca(1, 1)
t.cilindro(13, 23, 18, 28, BRONZE, False)
t.cilindro(9, 8, 22, 23, "CeyyY")
for x in range(10, 22): t.box(x, 11, x, 20, "e" if x in (10, 21) else "C")
f = [15, 13, 17, 13, 17, 13, 17, 15]
for i, y in enumerate(f): t.linha([(9+i*2-(i > 0), f[max(0, i-1)]), (9+i*2, y)], "Y")
for x in range(9, 23, 3): t.set(x, f[min(7, (x-9)//2)], "L")
t.box(11, 9, 20, 9, "L"); t.box(12, 10, 15, 10, "Y")
t.cilindro(5, 6, 8, 25, BRONZE); t.cilindro(23, 6, 26, 25, BRONZE); t.box(6, 6, 6, 25, "e"); t.box(24, 6, 24, 25, "e")
t.cilindro(3, 12, 4, 19, ACO); t.cilindro(27, 12, 28, 19, ACO)
t.carimbo(7, 21, ["K", "k"]); t.carimbo(25, 8, ["K", "k"]); t.carimbo(5, 17, ["k"])
t.recorta(); t.salva("p06")

# 7. Caixa-Preta de Memória Presa
t = peca(1, 1)
t.corpo(lambda x, y: cham(x, y, 3, 3, 28, 28, 6), "BDFHJ", base=0)
for a in ([(4, 23), (16, 11), (27, 22)], [(16, 4), (16, 11)]): t.linha([(x, y-1) for x, y in a], "A"); t.linha(a, "V")
for x, y in ((8, 19), (9, 18), (12, 15), (22, 17), (16, 7), (16, 11)): t.set(x, y, "Q")
t.box(20, 6, 23, 9, "A"); t.box(21, 7, 22, 8, "T"); t.set(21, 7, "U")
t.linha([(8, 9), (12, 5)], "F"); t.linha([(9, 10), (13, 6)], "D"); t.linha([(11, 25), (20, 25)], "D"); t.linha([(13, 23), (18, 23)], "v")
t.recorta(); t.salva("p07")

# 8. Carcaça Estanque Úmida
t = peca(2, 2, 4)
t.corpo(lambda x, y: cham(x, y, 3, 5, 60, 60, 7), FERRO)
def ch(x0, y0, x1, y1, c, r): t.corpo(lambda x, y: cham(x, y, x0, y0, x1, y1, c), r, fino=True)
ch(4, 6, 30, 27, 4, ACO); ch(36, 34, 60, 59, 4, "mmMnn"); ch(32, 4, 59, 20, 3, FERRO)
t.aro(31.5, 32.5, 12, 18, "AABDF"); t.bola(31.5, 32.5, 11, 11, "BBDFH")
t.box(24, 31, 39, 33, "A"); t.box(24, 31, 39, 31, "H"); t.box(30, 25, 32, 39, "A"); t.box(30, 25, 30, 39, "H"); t.bola(31.5, 32.5, 3, 3, FERRO)
t.solda([(10, 28), (13, 38), (11, 50)]); t.solda([(44, 22), (54, 27)])
for x, y in ((7, 9), (24, 9), (52, 7), (54, 52), (40, 53), (8, 54), (24, 54)): t.rebite(x, y)
for x, y, r in ((18, 48, ["mMm.", "MnMM", ".mMm"]), (46, 40, ["mMMn", ".mMm"]), (8, 20, ["MMm", "mnM"]), (34, 50, ["Mm", "nM", "mm"]), (50, 28, ["mM.", "MnM"])): t.carimbo(x, y, r, "GOEFHDMC")
for x, y, n in ((20, 52, 7), (45, 50, 6), (57, 24, 8), (6, 30, 7)): t.box(x, y, x, y+n, "S"); t.box(x+1, y+1, x+1, y+n-1, "T"); t.set(x, y+n, "J"); t.set(x+1, y+n, "T")
t.carimbo(22, 26, ["J", "T"]); t.carimbo(37, 40, ["J", "T"])
t.recorta(); t.salva("p08")
