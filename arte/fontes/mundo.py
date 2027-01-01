# O ferro-velho, visto de cima e inclinado: piso, paredes, fornalha e o que há solto na terra. Uso: arte/prompts.md.
# Ladrilho (aço, parede, porta) encosta na borda e emenda com o vizinho; o resto tem 2 px de margem. A terra é lisa, pintada pelo jogo. Blocos de 32x32, luz de cima e da esquerda.
import json
import sys
from tela import *
BRANCO, LARANJA = "FHJWW", "EEGOO"

# ───────── Ladrilhos ─────────
SOLTOS = {
    "stone": ["..AAAA..", ".AJJHHA.", "AJHHFFDA", "AHFFDDDA", ".AAAAAA.", "..bbbbbb"],
    "pebbles": [".AAA......", "AHFDA.....", ".AAA...AA.", "..bb..AFDA", ".......AA."],
    "mound": ["....gggggg....", "..ggffffffdd..", ".gfffffffdddd.", "fffffdddddddcc", ".ddddccccccc..", "...bbbbbbbb..."],
    "plate": ["..AAAAAAAA....", ".AJJJJHHHHAA..", "AHHHHGHHHFFFA.", "AHHGGGOHFFFFFA", ".AFFEGFFFDDDA.", "..AAAAAAAAAA..", "...bbbbbbbbbb."],
    "oil": ["...bbbbb....", ".bbbbbbbbb..", "bbbaaabbbbb.", "bbaaaaaabbbb", ".bbbbaabbbb.", "...bbbbbb..."]}
def solto(nome):
    """O que há pela terra. Quem espalha é src/ui/world/ground.ts, fora da grade: num ladrilho, a repetição aparecia."""
    linhas = SOLTOS[nome]; t = Tela(len(linhas[0])+4, len(linhas)+4); t.carimbo(2, 2, linhas)
    return t

def aco(n):
    """Piso da oficina: uma chapa por bloco, com sulco em volta."""
    t = Tela(32, 32, 60+n)
    t.box(0, 0, 31, 31, "D"); t.box(0, 0, 31, 0, "F"); t.box(0, 0, 0, 31, "F"); t.box(0, 31, 31, 31, "B"); t.box(31, 0, 31, 31, "B")
    for x, y in ((3, 3), (26, 3), (3, 26), (26, 26)): t.carimbo(x, y, ["HF", "FB"])
    if n == 1:  # chapa xadrez, gasta no meio
        for y in range(8, 25, 4):
            for x in range(8+(y//4) % 2*2, 25, 4): t.set(x, y, "F"); t.set(x+1, y-1, "F")
    if n == 2:
        t.riscos([(7, 20, 11), (12, 24, 7)], so="D", claro="F", escuro="B"); t.carimbo(19, 8, ["..CC.", ".CCCC", "CCECC", ".CCC."], "D")
    return t

def parede(n):
    """De frente: o topo, a chapa com nervuras e o rodapé. Um bloco de chão e meio bloco que sobe por cima do de trás."""
    t = Tela(32, 48, 80+n)
    t.box(0, 0, 31, 1, "A"); t.box(0, 2, 31, 10, "F"); t.box(0, 2, 31, 3, "J"); t.box(0, 4, 31, 4, "H"); t.box(0, 10, 31, 10, "D"); t.box(0, 11, 31, 12, "A")
    t.box(0, 13, 31, 43, "D"); t.box(0, 13, 31, 15, "B"); t.box(0, 44, 31, 47, "B"); t.box(0, 44, 31, 44, "F"); t.box(0, 47, 31, 47, "A")
    for x in (0, 16): t.box(x, 16, x, 43, "F"); t.box(x+1, 16, x+2, 43, "F"); t.box(x+3, 16, x+3, 43, "B")
    for x in (7, 23):
        for y in (19, 40): t.carimbo(x, y, ["JH", "FB"])
    if n == 1: t.ferrugem([(6, 24), (22, 31), (9, 33)], "DF"); t.escorre(24, 21, 9, 3, so="D")
    if n == 2:  # um respiro e um cano que passa
        for y in (22, 26, 30): t.box(5, y, 14, y+1, "A"); t.box(5, y+2, 14, y+2, "F")
    return t

def parede_lado():
    """A parede vista de topo: as que correm de cima para baixo."""
    t = Tela(32, 32, 90)
    t.box(0, 0, 31, 31, "F"); t.box(0, 0, 1, 31, "A"); t.box(30, 0, 31, 31, "A"); t.box(2, 0, 3, 31, "J"); t.box(4, 0, 4, 31, "H"); t.box(28, 0, 29, 31, "D")
    t.box(5, 0, 27, 0, "D"); t.box(5, 1, 27, 1, "H")
    for x in (8, 22): t.carimbo(x, 15, ["JH", "FB"])
    return t

def porta():
    """O vão: soleira amarela e preta, no nível do chão."""
    t = aco(0)
    for y in (0, 1, 2, 3, 28, 29, 30, 31):
        for x in range(32): t.set(x, y, "B" if (x+y) % 8 < 4 else "y" if y in (3, 31) else "Y")
    return t

# ───────── Fornalha: 3 blocos de largura, 3 de chão e 1 de chaminé ─────────
BOCA = lambda x, y: 34 <= x <= 61 and (y >= 92 and y <= 116 or oval(x, y, 48, 92, 14, 14))
def cone(t, x0, x1, y0, x2, x3, y1, rampa):
    """Um andar da torre: mais largo embaixo, com gomos que seguem a luz."""
    for y in range(y0, y1+1):
        k = (y-y0)/(y1-y0); a, b = round(x0+(x2-x0)*k), round(x1+(x3-x1)*k)
        for x in range(a, b+1):
            v = (x-a+.5)/(b-a+1)
            t.set(x, y, rampa[3 if v < .1 else 4 if v < .3 else 3 if v < .5 else 2 if v < .72 else 1 if v < .9 else 0])
        t.set(a-1, y, "A"); t.set(b+1, y, "A")
    for x in range(x2, x3+1): t.set(x, y1, "D"); t.set(x, y1+1, "A")
    for x in range(x0-1, x1+2): t.set(x, y0-1, "A")
def aba(t, x0, x1, y, rampa, alt=3):
    """O beiral entre dois andares."""
    t.box(x0-1, y-1, x1+1, y+alt, "A")
    for x in range(x0, x1+1):
        v = (x-x0)/(x1-x0); c = 4 if v < .35 else 3 if v < .6 else 2 if v < .85 else 1
        t.box(x, y, x, y+alt-1, rampa[c]); t.set(x, y+alt-1, rampa[max(0, c-2)])

def fornalha():
    t = Tela(96, 128, 5)
    # Atrás da torre: o cano que sobe pela esquerda e o de cobre pela direita.
    t.tubo([(21, 108), (14, 100), (14, 70), (20, 62), (34, 62)], 3.4, BRANCO, anel=12)
    t.tubo([(62, 52), (74, 54), (81, 64), (83, 94)], 2.6, COBRE, anel=9)
    # Chaminé, com o joelho para a direita.
    t.tubo([(48, 34), (48, 18), (51, 11), (60, 8)], 4.6, BRANCO, anel=9)
    for y in range(3, 15):
        for x in range(58, 65):
            if oval(x, y, 61, 8, 2.6, 4.4): t.set(x, y, "B")
    cone(t, 42, 54, 29, 40, 56, 42, BRANCO); aba(t, 39, 57, 42, LARANJA, 5)
    cone(t, 38, 58, 48, 34, 62, 66, BRANCO); aba(t, 32, 64, 66, BRANCO, 4)
    cone(t, 31, 65, 71, 24, 72, 118, BRANCO); aba(t, 20, 76, 118, "DFHHJ", 5)
    # Emendas, rebites e remendos.
    for x0, y0, x1, y1 in ((43, 49, 41, 65), (55, 49, 57, 65), (64, 72, 69, 117)): t.linha([(x0, y0), (x1, y1)], "F", "HJW")
    for x in (36, 46, 56): t.set(x, 69, "D")
    for x in (26, 70): t.carimbo(x, 113, ["JH", "HA"])
    t.carimbo(60, 53, ["AAAAA", "AJHHA", "AHFFA", "AHFDA", "AAAAA"], "FHJWA")
    t.box(63, 78, 69, 88, "A"); t.box(64, 79, 68, 87, "B"); t.box(64, 79, 68, 79, "F")
    for y in (81, 84): t.box(65, y, 67, y+1, "G" if y == 81 else "E")
    # A boca: arco de pedra, com o vão aberto para o fogo.
    for y in range(70, 119):
        for x in range(26, 71):
            if BOCA(x, y): continue
            fora = oval(x, y, 48, 92, 19.5, 19.5) or (28.5 <= x+.5 <= 67.5 and 92 <= y <= 117)
            borda = oval(x, y, 48, 92, 20.5, 20.5) or (27.5 <= x+.5 <= 68.5 and 92 <= y <= 118)
            if fora:
                dentro = any(BOCA(x+i, y+j) for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1)))
                v = (x-28)+(y-72)*.5
                t.set(x, y, "A" if dentro else "J" if v < 9 else "H" if v < 32 else "F" if v < 46 else "D")
            elif borda: t.set(x, y, "A")
    for a in range(-80, 81, 32):  # as juntas das pedras
        s, c = math.sin(math.radians(a)), math.cos(math.radians(a))
        t.linha([(48+s*15, 91-c*15), (48+s*19, 91-c*19)], "D", "JHF")
    for x0, x1 in ((28, 32), (63, 67)):
        for y in (100, 109): t.box(x0, y, x1, y, "D", "JHF")
    # O tanque da direita e o tambor.
    cilindro_em_pe(t, 76, 91, 92, 118, BRANCO); t.box(77, 96, 90, 98, "G"); t.box(77, 96, 82, 98, "O")
    cilindro_em_pe(t, 4, 17, 105, 121, "CEGOO"); t.box(5, 112, 16, 112, "C"); t.bola(10.5, 105, 4, 1.6, "AAAAA", False)
    t.ferrugem([(33, 74), (27, 101), (44, 53), (70, 103), (55, 57), (80, 107), (38, 62), (50, 32)], "FHJW")
    t.escorre(37, 76, 7, 2, "GO", "HJW"); t.escorre(58, 72, 6, 2, "EG", "FHJ")
    for y in range(128):
        for x in range(96):
            if BOCA(x, y): t.set(x, y, ".")
    return t
def cilindro_em_pe(t, x0, x1, y0, y1, rampa):
    """Tambor de pé: o corpo e a tampa oval."""
    cx, rx = (x0+x1+1)/2, (x1-x0+1)/2
    for y in range(y0, y1+4):
        for x in range(x0-1, x1+2):
            baixo = y < y1 or oval(x, y, cx, y1, rx, 3.2); fora = y < y1 or oval(x, y, cx, y1, rx+1, 4.2)
            if x0 <= x <= x1 and baixo:
                v = (x-x0+.5)/(x1-x0+1); t.set(x, y, rampa[2 if v < .1 else 4 if v < .32 else 3 if v < .52 else 2 if v < .74 else 1 if v < .92 else 0])
            elif fora: t.set(x, y, "A")
    for y in range(y0-5, y0+5):
        for x in range(x0-1, x1+2):
            if oval(x, y, cx, y0, rx, 3.2): t.set(x, y, rampa[3] if (x-cx)+(y-y0)*2 < 2 else rampa[2])
            elif oval(x, y, cx, y0, rx+1, 4.2) and y <= y0: t.set(x, y, "A")
            elif oval(x, y, cx, y0+1, rx, 3.2): t.set(x, y, rampa[1])

def acesa():
    """Cola a fornalha por cima do fogo do bake.mjs: arte/bruto/fogo.sprite.json."""
    fogo = json.loads((SAIDA / "fogo.sprite.json").read_text()); letra = {v: k for k, v in CORES.items() if v}
    troca = {k: (letra[v.lower()] if v else ".") for k, v in fogo["palette"].items()}; frente = fornalha(); quadros = []
    for q in fogo["frames"]:
        t = Tela(96, 128)
        for y in range(128):
            for x in range(96):
                if not BOCA(x, y): continue
                # O fundo da câmara em brasa, mais claro perto do chão.
                t.set(x, y, "I" if y > 112 else "R" if y > 100 or oval(x, y, 48, 104, 11, 16) else "r")
                fx, fy = x-32, y-118+len(q["rows"])
                if 0 <= fy < len(q["rows"]) and 0 <= fx < len(q["rows"][0]): c = troca[q["rows"][fy][fx]]; t.set(x, y, c if c != "." else t.get(x, y))
        t.carimbo(0, 0, ["".join(l) for l in frente.g]); quadros.append(t)
    return quadros

def brasa():
    """A luz da boca no chão, em lascas: duas figuras que se revezam."""
    quadros = []
    for n in range(2):
        t = Tela(128, 64, 21)
        for y in range(3, 60, 2):
            x = 2+t.rnd.randrange(4)
            while x < 122:
                w = t.rnd.randrange(3, 8); q = math.hypot((x+w/2-64)/52, (y-4)/48)+t.rnd.random()*.34; cor = None
                if q < .36: cor = "O" if t.rnd.random() < .5 else "I"
                elif q < .62: cor = "I" if t.rnd.random() < .45 else "G"
                elif q < .9: cor = "G" if t.rnd.random() < .3 else "E"
                if cor and n and t.rnd.random() < .22: cor = {"O": "I", "I": "G", "G": "E", "E": "E"}[cor]
                if cor and x+w < 126: t.box(x, y, x+w-1, y, cor); t.box(x+1, y+1, x+w-1, y+1, {"O": "G", "I": "G", "G": "E", "E": "E"}[cor])
                x += w+t.rnd.randrange(0, 3)+(2 if q > .6 else 0)
        quadros.append(t)
    return quadros

def salva_quadros(quadros, nome, ms):
    t = quadros[0]; t.salva(nome); f = SAIDA / f"{nome}.sprite.json"; d = json.loads(f.read_text())
    usadas = {c for q in quadros for l in q.g for c in l}
    d["palette"] = {k: v for k, v in CORES.items() if k in usadas}; d["frames"] = [{"ms": ms, "rows": ["".join(l) for l in q.g]} for q in quadros]
    f.write_text(json.dumps(d))

if __name__ == "__main__":
    for nome in SOLTOS: solto(nome).salva(nome)
    for n in range(3): aco(n).salva(f"floor{n}"); parede(n).salva(f"wall{n}")
    parede_lado().salva("wall-side"); porta().salva("door"); salva_quadros(brasa(), "embers", 300)
    if (SAIDA / "fogo.sprite.json").exists(): salva_quadros(acesa(), "furnace", 100)
