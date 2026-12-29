# O fundo da bancada: tampo de aço com furos de rosca a cada bloco, riscado de uso. Escuro e quieto: quem aparece são as peças.
import math
from tela import Tela, oval

t = Tela(256, 192, 7)
t.box(0, 0, 255, 191, "B")
# Uma placa por bloco: sulco em volta, luz em cima e à esquerda.
for by in range(0, 192, 32):
    for bx in range(0, 256, 32):
        t.box(bx, by, bx+31, by, "D"); t.box(bx, by, bx, by+31, "D")
        t.box(bx, by+31, bx+31, by+31, "A"); t.box(bx+31, by, bx+31, by+31, "A")
# Óleo velho: manchas em pontilhado. Cheias pareceriam buracos.
for cx, cy, rx, ry in ((52, 146, 15, 9), (200, 46, 11, 13)):
    for y in range(int(cy-ry-3), int(cy+ry+4)):
        for x in range(int(cx-rx-3), int(cx+rx+4)):
            r = 1 + .16*math.sin(3*math.atan2(y-cy, x-cx)+cx)
            if oval(x, y, cx, cy, rx*r, ry*r) and (x+y) % 2 == 0: t.set(x, y, "A", "B")
# Riscos de ferramenta, sempre no mesmo sentido.
for x, y, n in ((14, 58, 17), (20, 62, 9), (84, 26, 21), (150, 148, 25), (158, 152, 12), (222, 120, 15), (104, 172, 11), (232, 28, 9), (44, 104, 8), (178, 92, 10)):
    for i in range(n): t.set(x+i, y-i//2, "D", "BA")
# Ferrugem onde a tinta saiu.
for x, y in ((9, 170), (243, 74), (118, 13), (74, 84), (210, 178), (167, 118)):
    t.carimbo(x, y, ["..CC.", ".CCCC", "CCECC", ".CCC."], "BD")
# Um furo de rosca em cada encontro de quatro blocos.
FURO = [".DDDD.", "DAAAAF", "DAAAAF", "DAAAAF", "DAAAAF", ".FFFF."]
for y in range(32, 192, 32):
    for x in range(32, 256, 32): t.carimbo(x-3, y-3, FURO)
t.salva("bancada")
