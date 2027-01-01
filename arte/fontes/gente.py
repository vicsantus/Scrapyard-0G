# Quem anda pelo pátio: o personagem e os 8 clientes. 32x48 por quadro, com os pés no bloco de baixo. Um corpo só, em 3 vistas; cada pessoa troca a cabeça e as cores. Uso: arte/prompts.md.
# Cada tira tem 9 quadros: frente, costas e lado (para a direita; o jogo espelha), e em cada vista parado, passo e outro passo.
# As linhas se centram sozinhas. Os sinais viram cor em `PESSOAS`: cabelo ^~-, pele (|), casaco 123, lenço 456, calça 789. Letra é a cor de tela.py; espaço não pinta.
import sys
from tela import *

# ───────── Corpo ─────────
TRONCO = """
.A44444445555566A.
A4444444555556666A
AA111A4444555566A233AA
A11111AA44455566AA22233A
A1111A111AAAA222A222233A
A111AA1112AA22223AA2233A
A112AA111122AA222333AA223A
A112AA111122AA222333AA223A
A112AA111122AA2AAA33AA223A
A112AA1YY122AA2A2A33AA223A
A112AAeyYYeAAAeyyyeeAA223A
AGOGAA7EEA78888AEEE9AAOGGA
AGGEAA7CCA78888ACCC9AAGEEA
.AAA.A77778AAAA88899A.AAA.
"""
COSTAS = """
.A44444445555566A.
A4444444555556666A
AA111111122222222233AA
A1111111112222222222333A
A1111A11112222222A22233A
A111AA11112222233AA2233A
A112AA11112222223333AA223A
A112AA11112222223333AA223A
A112AA11112222223333AA223A
A112AA11122222222333AA223A
A112AAeeyyyyyyyyeeeeAA223A
AGOGAA77777888888999AAOGGA
AGGEAA77778888888999AAGEEA
.AAA.A77778AAAA88899A.AAA.
"""
LADO = """
..A4444455555566A.
..A4444555556666A.
..AA11112222233AA.
..A111112222233A..
..A11A1112A2233A..
..A11A1122A2233A..
..A11A1122A2233A..
..A11A1122A2233A..
..A11A1122A2333A..
..A11A1222A2333A..
..AeeA1122AeyyYA..
..A77AGOGA88899A..
..A77AGGEA88899A..
..A777AAA888899A..
"""
PERNA = ["A77788A", "A77788A", "A74458A", "A74558A", "A77888A", "A77888A", "AAAAAAAA", "AeeeCCCA", "AyeeeCCCA", "AeeCCCCCA", ".AAAAAAA."]
PERNA2 = ["A88899A", "A88899A", "A84459A", "A84569A", "A88999A", "A88999A", "AAAAAAAA", "AeeCCCCA", "AeeeCCCCA", "AeCCCCCCA", ".AAAAAAA."]
LADO_PARADO = """
..A7778888999A..
..A7778888999A..
..A7745888999A..
..A7774588999A..
..A7788888999A..
..A7788888999A..
..AAAAAAAAAAAA..
..AeeeeCCCCCCAA.
..AeeeCCCCCCCCCA
..AeCCCCCCCCCCCA
..AAAAAAAAAAAAAA
"""
LADO_PASSO = """
...A7778888999A...
..A7788AA888999A..
.A77888A.A889999A.
.A7788A...A889999A
A77888A...A888999A
AAA88A.....A88999A
AeeAAA....AAAAAAA.
AeeCCA....AeeCCCAA
AeeCCCA...AeCCCCCA
.AeCCA....AAAAAAAA
..AAA.............
"""
# ───────── Cabeça: sem chapéu, de cabelo curto ─────────
FRENTE = """
AAAAAAAA
AA^^^^~~~~AA
A^^^^^~~~~~~~A
A^^^^~~~~~~~~--A
A^^^~~~~~~~~~~~--A
A^^~~~~~~~~~~~~--A
A^^~((~~((((~~~--A
A^^(((((((((((|~-A
A^((((((((((((||-A
A^~(((((((((((|~-A
A^((AA((((((AA(|-A
AA((AW((((((AW(|AA
A(((AA((((((AA||)A
A|((((((||((((||)A
.A|(((((((((((|)A.
..A|(((EEEE((|)A..
...AA|((((((|AA...
"""
NUCA = """
AAAAAAAA
AA^^^^~~~~AA
A^^^^^~~~~~~~A
A^^^^~~~~~~~~--A
A^^^~~~~~~~~~~~--A
A^^^~~~~~~~~~~~--A
A^^^~~~~~~~~~~~--A
A^^~~~~~~~~~~~~--A
A^^~~~~~~~~~~~~--A
A^^~~~~~~~~~~~~--A
A^~~~~~~~~~~~~~--A
A(^~~~~~~~~~~~--|A
A(^~~~~~~~~~~---|A
A|^~~~~~~~~~~---)A
.A^~~~~~~~~~----A.
..A~~~~~~~~----A..
...AA||||||))AA...
"""
PERFIL = """
AAAAAAAA
AA^^^^~~~~AA
A^^^^^~~~~~~~A
A^^^^~~~~~~~~--A
A^^^~~~~~~~~~~--A.
A^^~~~~~~~~~~~--A.
A^^~~~~~~(((((((A.
A^^~~~~~((((((((A.
A^~~~~~~((((((((A.
A^~~~(|~(((((((|A.
A^~~(||(((((AA((A.
A~~~(||(((((AW((|A
A~~-||((((((AA((|A
.A--A((((((((((|A.
..AAA|(((((((((A..
....A||((((EEE|A..
....AA||||||AAA...
"""
# ───────── O que vai por cima da cabeça: (altura, linhas) em cada vista ─────────
OCULOS = {"f": (5, """
A^AYYYYAAAAYYYYA-A
AAYsSTTYAAYsSTTYeA
AeYSTUTYeeYSTUTyeA
A^AyyyyAAAAyyyyA-A"""), "c": (6, """
AAAAAAAAAAAAAAAAAA
AeeyyyyyyyyyyyeeeA
AAAAAAAAAAAAAAAAAA"""), "l": (5, """
A^^~~~~~~~~AYYYYA.
AAAAAAAAAAAYsSTTYA
AeyyyyyyyyyYSTUTYA
AAAAAAAAAAAAyyyyA.""")}
BONE = {"f": (0, """
....AAAAAAAAAA....
..AAIIIIWWRRRRAA..
.AIIIIIWTTWRRRRRA.
.AIIIIIWTTWRRRRrA.
AIIIIIIIWWRRRRRrrA
AIIIIIIRRRRRRRRrrA
AATTTTSSSSSSSSssAA
.AAAAAAAAAAAAAAAA."""), "c": (0, """
....AAAAAAAAAA....
..AAIIIIRRRRRRAA..
.AIIIIIRRRRRRRRRA.
.AIIIIRRRRRRRRRrA.
AIIIIIRRRRRRRRRrrA
AIIIIIRRRRRRRRRrrA
AIIIIRRAAAAARRRrrA
AAAAAA~~~~~~AAAAAA"""), "l": (0, """
....AAAAAAAAA.....
..AAIIIIIRRRRAA...
.AIIIIIIRRRRWWRA..
.AIIIIIRRRRRWTRRA.
AIIIIIIRRRRRRRRRA.
AIIIIIRRRRRRRRRrA.
AAIIRRRRRRRATTTSSA
.AAAAAAAAAAAATTSSS
...........AAAAAAA""")}
COQUE = {"f": (-2, """
......AAAAAA......
.....A^^~~~-A.....
...AAA^~~~~-AAA...
..A^^^^^~~~~~~-A..
.A^^^^^~~~~~~~~-A.
.A^YYYYYKKYYYyy-A.
A^^^yyyKkkKyye~--A
A^^^~~~~KK~~~~~--A
A^^((~~((((~~((~-A"""), "c": (-2, """
......AAAAAA......
.....A^^~~~-A.....
...AAA^~~~~-AAA...
..A^^^AAAAAA~~-A.."""), "l": (-2, """
..AAAAAA..........
.A^^~~~-A.........
.A^~~~~-AAAAAA....
..AAAAAA~~~~~~AA..
.A^^^^^~~~~~~~~-A.
.A^^^^~~~YYYYYKKA.
A^^^^~~~~yyyyyKkA.""")}
CAPUZ = {"f": (0, """
....AAAAAAAAAA....
..AAHHHHFFFFFFAA..
.AHHHHFFFFFFFFDDA.
AHHHFFFFFFFFFFFDDA
AHHAAAAAAAAAAAAFDA
AHAYYYYAAAAYYYYADA
AAYsSTTYAAYsSTTYAA
AHYSTUTYeeYSTUTyDA
AHAyyyyAAAAyyyyADA
AHA(((((((((((|ADA
AHA(AA((((((AA(ADA
AHA(AW((((((AW|ADA
AHA(AA((((((AA|ADA
AHA((((||((((||ADA
AHHA((((((((((ADDA
.AHHA((EEEE((ADDA.
..AHHAA((||AADDA.."""), "c": (0, """
....AAAAAAAAAA....
..AAHHHHFFFFFFAA..
.AHHHHFFFFFFFFDDA.
AHHHHFFFFFFFFFFDDA
AHHHFFFFFFFFFFFDDA
AHHHFFFFFFFFFFFDDA
AHHFFFFFFFFFFFFDDA
AHHFFFFFFFFFFFFDDA
AHHFFFFFFFFFFFFDDA
AHHFFFFFFFFFFFFDDA
AHHFFFFFFFFFFFDDDA
AHHFFFFFFFFFFFDDDA
AHFFFFFFFFFFFFDDDA
AHFFFFFFFFFFFDDDDA
AHFFFFFFFFFFDDDDDA
.AHFFFFFFFFDDDDDA.
..AAHFFFFFDDDDAA.."""), "l": (0, """
....AAAAAAAA......
..AAHHHHFFFFAA....
.AHHHHFFFFFFFDAA..
AHHHFFFFFFFFFFDDA.
AHHHFFFFFFFAAAAAA.
AHHFFFFFFFAAYYYYA.
AHHFFFFFFAeYsSTTYA
AHHFFFFFFAyYSTUTYA
AHHFFFFFFAAAyyyyA.
AHHFFFFFFA(((((|A.
AHHFFFFFFA((AA((A.
AHFFFFFFDA((AW((|A
AHFFFFFFDA((AA((|A
AHFFFFFDDA((((((A.
.AHFFFFDDAA((((|A.
..AHFFFDDDA(EEEA..
...AAHFDDDAAAAA...""")}
FOLHAS = {"f": (-1, """
..AAAA.AAAAA.AAA..
.AMMmAAMMMmAAXXmA.
AMMMnMMMMnmMAXYXXA
AMMnMMnMMMMmAXXYXA
AnMMMMnMMMMMMAXXmA
AAMMnMMMnMMMmMMmAA
AMMAnMMMAMMMAMMMmA
AMMA((AMMA((AMMAmA
AmA((((AA((((AA|AA"""), "c": (-1, """
..AAAA.AAAAA.AAA..
.AMMmAAMMMmAAMMmA.
AMMMnMMMMnmMMmMMmA
AMMnMMnMMMMmMMnMmA
AnMMMMnMMMMMMMnMmA
AMMMnMMMnMMMmMMmmA
AMMMnMMMMMnMMMMmmA
AnMMMMnMMMMMnMMmmA
AMMnMMMMnMMMMMmmmA
AMMMAMMMMAMMMAMmmA
AMMA.AMMA.AMMA.AmA"""), "l": (-1, """
..AAAA.AAAA.AA....
.AMMmAAMMMmAXXA...
AMMMnMMMMnMAXYXA..
AMMnMMnMMMMmAXXA..
AnMMMMnMMMMMMMmA..
AMMMnMMMnMMMmMMA..
AMMMnMMMAMMMAAMA..
AnMMMMAA((AA((A(A.
AMMnMMA((((((((((A
AMMMAA.....       """)}
QUEPE = {"f": (-1, """
..AAAAAAAAAAAAAA..
AASSsssYYsssssssAA
ASSssssYyssssssaaA
.ASssssYysssssaaA.
..ASssssssssssaA..
..AYYyyyyyyyyeeA..
.ABDBBBBBBBBBBAAA.
.AAAAAAAAAAAAAAAA."""), "c": (-1, """
..AAAAAAAAAAAAAA..
AASSsssssssssssaAA
ASSssssssssssssaaA
.ASsssssssssssaaA.
..ASssssssssssaA..
..AYYyyyyyyyyeeA..
..AAAAAAAAAAAAAA.."""), "l": (-1, """
..AAAAAAAAAAAAAA..
.ASSssssssssssYYA.
.ASssssssssssssYaA
..ASsssssssssssaA.
..ASssssssssssaA..
..AYYyyyyyyyyyeA..
..AAAAAAAAABDBBBBA
...........AAAAAAA""")}
CAPACETE = {"f": (0, """
....AAAAAAAAAA....
..AAYYYYHHYYyyAA..
.AYYYYYHTUHYyyyyA.
.AYYYYYHTTHYyyyyA.
AYYYYYYYHHYYyyyyeA
AYYYYYYYYYYYyyyyeA
AALYYYYYYYYYyyyeAA
AAAAAAAAAAAAAAAAAA"""), "c": (0, """
....AAAAAAAAAA....
..AAYYYYYYYYyyAA..
.AYYYYAYYYAYyyyyA.
.AYYYYAYYYAYyyyyA.
AYYYYYAYYYAYyyyyeA
AYYYYYYYYYYYyyyyeA
AALYYYYYYYYYyyyeAA
AAAAAAAAAAAAAAAAAA"""), "l": (0, """
....AAAAAAAAA.....
..AAYYYYYYYyyAA...
.AYYYYAYYYyyHHyA..
.AYYYYAYYYyHTUHA..
AYYYYYAYYYyyHHyyA.
AYYYYYYYYYyyyyyeA.
AALYYYYYYYYyyyyeAA
AAAAAAAAAAAAAAAAAA""")}
CALVO = {"f": (0, """
....AAAAAAAAAA....
..AA((((((((||AA..
.A(((((((((((||)A.
A((UU((((((((||))A
A(((((((((((((||)A
A(((((((((((((||)A
A((((((((((((((|)A
AA((WW(((((WW(||AA
.A((YYYY((YYYY(|)A
.AAYTUTYYYYTUTYAA.
.AAYTATY((YTATYAA.
.AA(yyyy((yyyy|AA."""), "c": (0, """
....AAAAAAAAAA....
..AA((((((((||AA..
.A(((((((((((||)A.
A((UU((((((((||))A
A(((((((((((((||)A
A(((((((((((((||)A
A((((((((((((|||)A
A((((((((((((||))A
AWWWJJJJJJJJHHHHHA
AWWJJJJJJJJJHHHHHA
AWWWJJJJJJJJJHHHHA"""), "l": (0, """
....AAAAAAAA......
..AA((((((((AA....
.A((((((((((||A...
A((UU((((((((||A..
A((((((((((((((|A.
A((((((((((((((|A.
A(((((((((((((((A.
AWWJ(((((((WW(((A.
WWWJJ(((((YYYY((A.
AWWJJAAAAYTUTYY(A.
WWJJJ(||(YTATY((|A
AWWJH(||((yyyy((|A
WWJHA((((((((((((A""")}
TUFOS = {"f": (7, """
.AAA................AAA.
AWWWA..............AJJHA
AWWWWA............AJJHHA
.AWWWA............AJJHA.
AWWWWA............AJJHHA
.AAAAA............AAAAA.""".replace(".", " ")), "c": (7, """
.AAA................AAA.
AWWWA..............AJJHA
AWWWWA............AJJHHA
.AWWWA............AJJHA.
AWWWWA............AJJHHA
.AAAAA............AAAAA.""".replace(".", " "))}
TOPETE = {"f": (-1, """
......AAAAAAAA....
...AAA^^^^~~~~AA..
..A^^^^^^~~~~~~~A.
.A^^^^^~~~~~~~~~-A
.A^^^~~~~^^~~~~~-A
A^^^~~~^^~~~~~~--A
A^^~~~~~~~~~~~~--A
A^~((((((~~~~~~--A
A^((((((((((((|~-A"""), "l": (-1, """
.......AAAAAAAA...
...AAAA^^^^~~~~AA.
..A^^^^^^~~~~~~~~A
.A^^^^^~~~~^^~~~~A
A^^^^~~~~^^~~~~~~A
A^^^~~~~~~~~~~~~AA
A^^~~~~~~~~~~~~AA.
A^^~~~~~((((((((A.""")}
BARBA = {"f": (13, """
A^^((((||||(((~~-A
A^^^^^^^^~~~~~~~-A
.A^^^^^AAAA~~~--A.
..A^^^^^~~~~~~-A..
   AAAA^~~-AAAA   """), "l": (13, """
.A--A^(((((((((|A.
..AAA^^^((((~~~~A.
....A^^^^^~AAA~A..
....AA^^^~~~~-A...""")}
BIGODE = {"f": (13, """
    WWWWWWWJJJ    
    WWAAAAAAJJ    """), "l": (13, """
         WWWWWJJ  
          WAAAJ   """)}
BRINCO = {"f": (13, """
Y                Y
Y                y"""), "l": (13, """
     Y            
     y            """)}
GOLA = {"f": (16, """
  A44A      A55A  
 A4444AAAAAA5556A 
 A4444444555556A  """), "c": (15, """
  A444444555556A  
 A44444445555566A """), "l": (16, """
  A4444A    A56A  
  A44444AAAA556A  """)}
JALECO = {"f": (18, """
  A W45556J A  
   AWWVVJJA    
    AWVVJA     
     AVVA      """)}
CORRENTE = {"f": (18, """
 Y          y 
  Y        y  
   YYYYyyyy   """)}
FAIXA = {"f": (21, """
  YYYY  YYYYY  
  LLLL  LLLLL  """), "c": (21, """
  YYYYYYYYYYY  
  LLLLLLLLLLL  """)}
OMBRO = {"f": (19, """
AYYYYA            AyyyyA
 yyyy              eeee """), "c": (19, """
AYYYYA            AyyyyA
 yyyy              eeee """)}
MOCHILA = {"c": (19, """
AEEA      AEEA
AAAAAAAAAAAAAA
AOGGGGGGGGEEEA
AOGGGGGGGGEEEA
AGEEEEEEEEECCA
AOGGAYYyAGEEEA
AOGGGAyeAGEEEA
AOGGGGGGGGEEEA
AGGGGGGGGEEEEA
AAAAAAAAAAAAAA"""), "l": (19, """
AAAAA           
AOGGEA          
AOGGEA          
AGEECA          
AOGYEA          
AOGGEA          
AOGGEA          
AAAAA           """)}

PESSOAS = {  # cores: cabelo, pele e boca-escura, casaco, lenço, calça
    "player": ("FDB" "OGE" "Kkm" "IRr" "FDB", [OCULOS, MOCHILA]),
    "caminhoneiro": ("GEC" "OGE" "OGE" "HFD" "FDB", [BONE, BARBA, FAIXA]),
    "colecionadora": ("JHF" "LOG" "QVv" "QVv" "Vvv", [COQUE, GOLA]),
    "contrabandista": ("FDB" "GEC" "HFD" "IRr" "DBB", [CAPUZ]),
    "cultivadora": ("Mmm" "nMm" "Yye" "JHF" "GEC", [FOLHAS]),
    "inspetor": ("WJH" "OGE" "Sss" "BBA" "DsB", [QUEPE, BIGODE, OMBRO]),
    "novato": ("GEC" "LOG" "WJH" "IRr" "Sss", [CAPACETE]),
    "cientista": ("WJH" "Kkk" "WJH" "Vvv" "HFD", [CALVO, TUFOS, JALECO]),
    "revendedor": ("DBA" "OGE" "XXr" "QVv" "DBB", [TOPETE, BRINCO, CORRENTE]),
}
def linhas(texto, cores):
    troca = str.maketrans(dict(zip("^~-(|)123456789", cores)))
    return [l.translate(troca) for l in texto.strip("\n").split("\n")]
def centra(t, y, l):
    for j, r in enumerate(l): t.carimbo(16-len(r)//2, y+j, [r.replace(" ", ".")])
def apaga(t, y, l):
    """Onde o chapéu traz ponto, o que havia por baixo some: a silhueta passa a ser a dele."""
    for j, r in enumerate(l):
        for i, c in enumerate(r):
            if c == ".": t.set(16-len(r)//2+i, y+j, ".")
TOPO = 3
def quadro(quem, vista, passo):
    """`passo`: 0 parado, 1 e 2 os dois lados do passo. No passo o corpo sobe 1 px; os pés é que ficam."""
    cores, extras = PESSOAS[quem]; t = Tela(32, 48); sobe = 1 if passo else 0; corpo = TOPO+17-sobe
    if vista == "l":
        # No outro passo quem está na frente é a outra perna: os tons trocam de lado.
        pernas = linhas((LADO_PASSO if passo else LADO_PARADO).translate(str.maketrans("78", "87") if passo == 2 else {}), cores)
        centra(t, TOPO+30-sobe, pernas[:1]*(1+sobe)+pernas[1:])
    else:
        a, b = linhas("\n".join(PERNA), cores), linhas("\n".join(PERNA2), cores)
        for lado, l in ((0, a), (1, b)):
            alto = 3 if passo == lado+1 else 0  # a perna do passo sobe: o pé sai do chão
            if sobe and not alto: l = [l[0]]+l
            for j, r in enumerate(l): t.carimbo((8 if len(r) < 8 else 7 if len(r) < 9 else 6) if not lado else 17, TOPO+31+j-alto-(sobe and not alto), [r])
    for j, r in enumerate(linhas({"f": TRONCO, "c": COSTAS, "l": LADO}[vista], cores)):
        if vista != "l" and passo and j > 5:  # a mão do lado contrário acompanha
            r = list(r); k = 21 if passo == 1 else 0; base = linhas(TRONCO if vista == "f" else COSTAS, cores)
            if j+1 < len(base) and len(base[j+1]) == 26 == len(r): r[k:k+5] = base[j+1][k:k+5]
            r = "".join(r)
        centra(t, corpo+j, [r])
    rosto = linhas({"f": FRENTE, "c": NUCA, "l": PERFIL}[vista], cores); centra(t, TOPO-sobe, rosto)
    for e in extras:
        if vista in e:
            y, texto = e[vista]; l = linhas(texto, cores); apaga(t, TOPO-sobe+y, l); centra(t, TOPO-sobe+y, l)
    return t
if __name__ == "__main__":
    for quem in sys.argv[1:] or PESSOAS:
        tira = Tela(32*9, 48)
        for i, (vista, passo) in enumerate((v, p) for v in "fcl" for p in range(3)): tira.carimbo(i*32, 0, ["".join(l) for l in quadro(quem, vista, passo).g])
        tira.salva(f"walk-{quem}")
