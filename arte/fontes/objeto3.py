# Geladeira Orbital: esmalte branco sujo, gelo em cima, limo embaixo, módulo alienígena enxertado.
from tela import *
ESMALTE = "DHJWW"
GELO = [[".TU.", "UWUT", ".UT."], ["U..", "WU.", "UWT", ".T."], ["..U.", "TUWU", ".TUT"], ["TU", "UW", ".T"]]
LIMO = [[".nM.", "NnMm", ".Mm."], ["Mn.", "nNM", ".Mm"], [".MnM", "MnNn", ".mM."]]
t = Tela(256, 192, 11)
t.tubo([(243, 38), (243, 152)], 4, ACO)   # puxador
for y in (34, 146): t.corpo(lambda x, z: cham(x, z, 228, y, 249, y+11, 3), ACO, fino=True)
t.corpo(lambda x, y: cham(x, y, 4, 8, 236, 186, 10), ESMALTE)
t.emenda(6, 86, 234, 86, "F", "W", "HJW"); t.box(6, 85, 234, 85, "H", "J")
t.emenda(138, 90, 138, 184, "F", "W", "HJW")
# módulo de estase, enxertado
t.corpo(lambda x, y: cham(x, y, 141, 15, 225, 98, 12), GRAFITE)
for a in ([(150, 24), (156, 18), (212, 18), (220, 26), (220, 60)], [(146, 70), (146, 86), (152, 93), (200, 93), (212, 81), (220, 81)], [(204, 48), (212, 48), (212, 66)]):
    t.linha([(x, y-1) for x, y in a], "A"); t.linha(a, "S"); t.box(a[1][0], a[1][1], a[1][0]+1, a[1][1], "U")
for v in ((32, 32, 64, 32), (32, 96, 64, 64), (160, 128, 64, 32)): t.vao(*v)
t.vao(160, 32, 32, 32, "BDFHU")
# fundo dos vãos
for y in (40, 48, 56): t.box(38, y, 90, y, "D", "B"); t.box(38, y+1, 90, y+1, "A", "B")
for x, y in ((42, 108), (84, 108), (42, 150), (84, 150)): t.anel(x, y, 4, "D", "B"); t.box(x-1, y-1, x, y, "A")
t.anel(64, 129, 15, "D", "B"); t.anel(64, 129, 8, "A", "B")
for r, c in ((11, "s"), (7, "S"), (3, "T")): t.anel(177, 49, r, c, "B")
for x in range(170, 222, 8): t.box(x, 136, x+3, 137, "A", "B"); t.box(x, 138, x+3, 138, "D", "B")
t.bola(192, 150, 4, 4, "ABDFH")
# junta da grade traseira
t.box(28, 18, 100, 18, "F"); t.box(28, 19, 100, 19, "A"); t.box(28, 20, 100, 20, "W")
t.ranhuras(108, 132, 28, 76, 7, "J", "F", "W")
t.furo(16, 115); t.furo(112, 154); t.furo(176, 83); t.terminal(115, 109)
# termostato
t.box(107, 122, 131, 142, "A"); t.box(108, 123, 130, 141, "D")
for i, c in enumerate("STUJORR"): t.box(110+i*3, 125, 111+i*3, 126, c)
t.bola(119.5, 134.5, 5.5, 5.5, ACO); t.linha([(119, 134), (115, 131)], "R")
# pictograma de gelo, ímãs e etiqueta
t.carimbo(12, 24, ["FFFFFFFFFFFFF", "FSSSSSSSSSSSF", "FSSSSSWSSSSSF", "FSSWSSWSSWSSF", "FSSSWSWSWSSSF", "FSSSSWWWSSSSF", "FSWWWWWWWWWSF", "FSSSSWWWSSSSF", "FSSSWSWSWSSSF", "FSSWSSWSSWSSF", "FSSSSSWSSSSSF", "FSSSSSSSSSSSF", "FFFFFFFFFFFFF"])
t.carimbo(149, 106, ["...R...", "...R...", ".RRRRR.", "..RRR..", ".RR.RR.", "FF...FF"]); t.bola(170, 109, 3.5, 3.5, BRONZE, False); t.linha([(167, 113), (173, 113)], "H")
t.box(196, 104, 222, 114, "W"); t.box(196, 115, 222, 115, "H"); t.box(195, 104, 195, 115, "H")
for i, x in enumerate(range(198, 221)): t.box(x, 106, x, 111, "A" if (i*7) % 5 in (0, 1, 3) else "W")
# gelo em volta da serpentina e do módulo
for x, y in ((26, 26), (34, 25), (47, 27), (60, 25), (75, 26), (88, 25), (98, 30), (99, 44), (99, 58), (26, 40), (25, 55), (30, 66), (44, 68), (58, 67), (72, 68), (86, 67), (96, 67), (154, 27), (170, 26), (190, 28), (195, 40), (153, 62), (180, 68), (10, 14), (104, 12), (62, 12)):
    t.carimbo(x, y, t.rnd.choice(GELO))
for x, y, n in ((38, 71, 9), (66, 71, 12), (92, 70, 7), (52, 71, 5), (182, 71, 6)): t.box(x, y, x+1, y+n//2, "U"); t.box(x, y+n//2, x, y+n, "T")
# limo que sai do dreno, ferrugem do compressor
for a in ((166, 166, 15), (180, 166, 10), (198, 166, 17), (214, 166, 12)): t.escorre(*a, 4, "nM", "HJWF")
for x, y in ((156, 164), (172, 165), (190, 166), (208, 164), (226, 160), (152, 146), (160, 180), (186, 181), (216, 180), (228, 176)): t.carimbo(x, y, t.rnd.choice(LIMO), "DFHJW")
for a in ((40, 167, 12), (72, 167, 15), (92, 167, 8), (14, 122, 14), (110, 161, 11), (8, 60, 9, 2)): t.escorre(*a, so="HJW")
t.ferrugem(((10, 172), (24, 180), (120, 178), (228, 92), (100, 90), (8, 90), (232, 20), (130, 90), (20, 100)), "HJWF")
t.riscos(((108, 82, 9), (16, 74, 7), (146, 172, 5), (204, 122, 8), (112, 172, 8)), "J", "W", "H")
for x, y in ((12, 48), (12, 78), (128, 14), (228, 104), (12, 160), (142, 118), (142, 176)): t.rebite(x, y)
t.salva("o3")

# 9. Serpentina Criogênica
t = peca(2, 1, 3)
for x in range(12, 53, 5): t.box(x, 4, x+1, 27, "D"); t.box(x+2, 4, x+2, 27, "A"); t.box(x, 4, x, 27, "F")
t.tubo([(5, 7), (51, 7), (55, 9), (55, 13), (51, 15.5), (12, 15.5), (8, 18), (8, 21), (12, 24), (59, 24)], 2.6, ESMALTE)
for x, y in ((14, 5), (24, 7), (38, 4), (47, 6), (20, 14), (33, 15), (44, 13), (53, 11), (16, 23), (28, 22), (40, 24), (50, 22), (8, 17)): t.carimbo(x, y, t.rnd.choice(GELO))
for x in (18, 31, 43): t.box(x, 27, x, 28, "T"); t.set(x+1, 27, "U")
t.box(4, 5, 5, 9, "G"); t.box(58, 22, 59, 26, "G"); t.set(4, 5, "O"); t.set(58, 22, "O")
t.recorta(); t.salva("p09")

# 10. Compressor de Pistão Solto
t = peca(2, 2, 6)
for x, y in ((8, 8), (55, 8), (8, 55), (55, 55)): t.bola(x, y, 5, 5, "ABDFH"); t.box(x-1, y-1, x, y, "A")
t.corpo(lambda x, y: cham(x, y, 7, 9, 56, 56, 6), ACO)
for y in range(16, 52, 5): t.box(11, y, 20, y+1, "A"); t.box(11, y+2, 20, y+2, "H")
t.tubo([(46, 40), (55, 40), (55, 26), (60, 26)], 3, COBRE)
t.aro(36, 33, 10, 15, ACO); t.bola(36, 33, 9, 9, "BDFHJ"); t.anel(36, 33, 6, "D"); t.bola(36, 33, 3, 3, "CEGOO")
for a, b in ((36, 20), (24, 33), (48, 33), (36, 46)): t.box(a-1, b-1, a, b, "W"); t.set(a, b, "A")
t.box(23, 50, 43, 54, "A"); t.box(24, 51, 42, 53, "y"); t.box(24, 51, 42, 51, "Y"); t.box(27, 52, 38, 52, "e")
t.tubo([(45, 13), (51, 7)], 2, ACO); t.bola(52, 6.5, 3.4, 3.4, FERRO); t.linha([(51, 7), (53, 5)], "A")
for x, y in ((12, 52), (48, 50), (26, 13), (44, 47), (20, 44)): t.carimbo(x, y, t.rnd.choice(MANCHAS), "DFH")
t.carimbo(26, 16, ["CC", "CCC"], "FH"); t.carimbo(47, 46, [".CC", "CCC", "CC."], "FHD")
t.recorta(); t.salva("p10")

# 11. Estabilizador de Estase Prismático
t = peca(1, 1)
def lado(p, a, b): return (b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])
def tri(a, b, c, cor):
    for y in range(32):
        for x in range(32):
            s = [lado((x+.5, y+.5), *q) for q in ((a, b), (b, c), (c, a))]
            if min(s) >= 0 or max(s) <= 0: t.set(x, y, cor)
t.corpo(lambda x, y: cham(x, y, 3, 11, 28, 20, 3), "ABDFH", fino=True)
P = [(16, 3), (26, 10), (26, 22), (16, 29), (6, 22), (6, 10)]; I = [(16, 9), (21, 12.5), (21, 19.5), (16, 23), (11, 19.5), (11, 12.5)]
for i, c in enumerate("UTSsSJ"):
    j = (i+1) % 6; tri(P[i], P[j], I[i], c); tri(P[j], I[j], I[i], c)
for y in range(9, 23):
    for x in range(11, 21):
        if all(lado((x+.5, y+.5), I[i], I[(i+1) % 6]) >= 0 for i in range(6)): t.set(x, y, "W" if x+y < 29 else "U")
t.linha([(18, 18), (19, 17)], "Q"); t.linha([(13, 13), (15, 11)], "W"); t.linha([(24, 12), (24, 20)], "T"); t.box(8, 12, 8, 17, "W")
t.recorta(); t.salva("p11")

# 12. Bandeja de Dreno Bolorenta
t = peca(2, 1, 9)
t.corpo(lambda x, y: cham(x, y, 3, 4, 60, 27, 5), FERRO, fino=True)
t.box(7, 8, 56, 23, "A"); t.box(8, 9, 55, 22, "m"); t.box(8, 9, 55, 10, "A")
for cx, cy, a, b in ((18, 16, 9, 5), (36, 18, 12, 4), (48, 14, 6, 4), (27, 12, 7, 2.5)):
    for y in range(9, 23):
        for x in range(8, 56):
            if oval(x, y, cx, cy, a, b): t.set(x, y, "M", "m")
for x, y, r in ((18, 15, 3.5), (25, 18, 2.6), (13, 18, 2.4), (40, 17, 3.5), (47, 13, 2.6), (34, 13, 2.2), (47, 19, 2)): t.bola(x, y, r, r, "mMnNL")
for x, y in ((30, 20), (22, 11), (52, 17), (36, 20), (10, 13)): t.box(x, y, x+1, y, "n", "Mm")
t.carimbo(10, 21, ["SS", "ST"], "mM"); t.carimbo(52, 11, ["ST"], "mMA")
for x, n in ((14, 3), (33, 4), (50, 3)): t.box(x, 24, x+1, 24+n, "n"); t.set(x, 24, "N")
for x, y in ((5, 10), (55, 25), (28, 5), (44, 25), (4, 20)): t.carimbo(x, y, ["EE", ".C"], "GO")
t.recorta(); t.salva("p12")
