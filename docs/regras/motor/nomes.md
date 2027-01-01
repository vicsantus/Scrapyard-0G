# Nomes procedurais (português)

Gramática que dá nome às criações. O motor escolhe **chaves**; o idioma ativo transforma chaves em texto ([idiomas.md](../tecnico/idiomas.md)).

Molde: `[Prefixo?][Núcleo] [Modificador] [Sufixo]`, com teto de **46 caracteres**.

## Passos

1. **Núcleo:** sai da função primária. Entre as opções dela, sorteia pelo hash das peças: as mesmas peças dão o mesmo nome em qualquer aparelho. Ele fixa o gênero, e todos os adjetivos concordam.
2. **Prefixo** (máx. 1, opcional), o de maior prioridade que valer e não repetir a etiqueta `lex` do núcleo. Gatilhos na tabela abaixo.
3. **Modificador:** a reação útil de maior bônus (empate: menor id); depois, o atributo mais forte do vetor final, com 15 ou mais (empate: ordem dos 12 atributos). Pula o candidato cuja etiqueta `lex` já apareceu no núcleo ou no prefixo. Se nada servir, o nome sai sem modificador.
4. **Sufixo** (máx. 1): Anomalia de fusão 72–92 > Mk-II 68 > Gambiarra 60 > Origem 45–55. Respeita a etiqueta `lex` de tudo o que já entrou.
5. **Anti-cacofonia:** se o modificador começa com "de", o sufixo que começa com "de" vira adjetivo flexionado (de Corsário → Corsário/Corsária, de Escória → Escorificado/Escorificada). "Da" e "do" ficam.
6. **Teto:** se a frase passar de 46 caracteres no idioma ativo, sai sem o sufixo. A receita guardada não muda. Sem sufixo, o maior nome tem 33.

| Prefixo | Prioridade | Gatilho |
|---|---|---|
| `CRONO` | 90 | marca `ANOM_SINGUL` em alguma peça. Gravidade alta sozinha não conta |
| `NEO` | 75 | 2 ou mais peças fundidas na montagem. Com uma só, o sufixo já conta a história |
| `PSEUDO` | 72 | 2 ou mais `GAMBIARRA`, somando as juntas e os defeitos das peças |
| `HIPER` | 65 | instabilidade final ≥ 65 |
| `PROTO` | 60 | peça de profundidade ≥ 2 na montagem |
| `CRIO` · `TERMO` · `BIO` | 50 | Temperatura ≤ -75 · ≥ +75 · Vivo ≥ 75, no vetor final. Vale o de maior valor; no empate, a temperatura |
| `MINI` | 20 | até 2 peças |

Gatilhos do sufixo: anomalia, pelas marcas de linhagem das peças; `REC_MK2`, com peça de profundidade ≥ 1; `ACAB_GAMBIARRA`, com 1 gambiarra ou mais; origem, a que soma mais sucatas originais. Empate de origem: a prioridade do sufixo; depois, `ORIG_COLONIA` antes de `ORIG_PIRATA`.

"Gambiarra" conta só o defeito `GAMBIARRA`; cicatriz de peça viva não vira "Remendado".

Ortografia: r e s dobram depois de vogal (Protorreator, Pseudossirene); hífen só antes de h, de vogal igual (sem contar o acento: Termo-órgão) ou de r com Hiper/Super; o resto cola (Crioturbina, Minilanterna, Hipersirene). Contrações obrigatórias: de + a = da, de + o = do, em + o = no.

## Léxico

| Slot | Chave | Prioridade / gatilho | Forma (M/F) | lex |
|---|---|---|---|---|
| Prefixo | CRONO / NEO / PSEUDO | 90 (Singularidade) / 75 (Fusão) / 72 (Gambiarra ≥ 2) | Crono- / Neo- / Pseudo- (ortografia PT-BR) | singularidade_lex / fusao_lex / gambiarra_lex |
| Prefixo | HIPER / PROTO | 65 (Instab ≥ 65) / 60 (Recursão ≥ 2) | Hiper- / Proto- (duplica r/s) | instavel_lex / recursivo_lex |
| Prefixo | CRIO / TERMO / BIO / MINI | 50 (Polo extremo) / 20 (≤ 2 peças) | Crio- / Termo- / Bio- / Mini- | frio_lex / calor_lex / bio_lex / compacto_lex |
| Núcleo | REFRIGERACAO | Função primária | Geladeira (F) · Condensador (M) · Frigobar (M) | frio_lex · umidade_lex · frio_lex |
| Núcleo | ILUMINACAO | Função primária | Lanterna (F) · Farol (M) · Holofote (M) | luz_simples_lex |
| Núcleo | GERADOR_ENERGIA | Função primária | Reator (M) · Dínamo (M) · Bateria (F) · Chaleira (F) | reator_lex · inducao_lex · bateria_lex · calor_lex |
| Núcleo | PROPULSOR | Função primária | Propulsor (M) · Turbina (F) · Catapulta (F) | empuxo_lex · rotacao_lex · empuxo_lex |
| Núcleo | MUSICA_ALERTA | Função primária | Órgão (M) · Sirene (F) · Buzina (F) | musica_lex · alerta_lex · som_lex |
| Núcleo | ARMA_IMPROVISADA | Função primária | Canhão (M) · Rifle (M) · Morteiro (M) | arma_lex |
| Núcleo | BIOCULTIVO_SUPORTE | Função primária | Incubadora (F) · Estufa (F) · Digestor (M) | cultivo_lex · cultivo_lex · metano_lex |
| Núcleo | ARTE_BIZARRA / SUCATA | Função primária / Fallback | Escultura (F) · Totem (M) · Monólito (M) / Trambolho (M) | arte_lex / sucata_lex |
| Núcleo | BOMBA | Energia ≥ 75 com instabilidade ≥ 40, sobre qualquer função | Bomba (F) · Petardo (M) · Detonador (M) | bomba_lex |
| Modificador | R01 / R02 / R03 / R04 / R05 | Reação ativa dominante | Termoelétrico/a · a Vapor · Supercondutor/a · de Indução · de Reator | calor_lex · vapor_lex · supercond_lex · inducao_lex · reator_lex |
| Modificador | R06 / R07 / R08 / R09 / R10 | Reação ativa dominante | Bioluminescente · Metânico/a · de Arco Solar · Ressonante · de Fumaça | bio_lex · metano_lex · solar_lex · ressonancia_lex · fumaca_lex |
| Modificador | R11 / R12 / R13 / R14 / R15 / R26 | Reação ativa dominante | Eletromagnético/a · Eletrostático/a · Giroscópico/a · de Esporos · Nebular · Orbitante | mag_lex · estatico_lex · rotacao_lex · esporo_lex · nebula_lex · orbital_lex |
| Modificador | ATTR_RAD / ATTR_CAL / ATTR_FED / ATTR_FRIO | Fallback por atributo dominante | Isotópico/a · de Plasma · Fétido/a · Criogênico/a | rad_lex · calor_lex · fedor_lex · frio_lex |
| Modificador | ATTR_ENER_POS / ATTR_ENER_NEG / ATTR_GRAV_POS / ATTR_GRAV_NEG | Fallback por atributo dominante | Elétrico/a · Faminto/a · Pesado/a · Flutuante | eletrico_lex · dreno_lex · peso_lex · empuxo_lex |
| Modificador | ATTR_UMID / ATTR_FUM / ATTR_BAR / ATTR_BRILHO | Fallback por atributo dominante | Encharcado/a · Fumegante · Barulhento/a · Reluzente | umidade_lex · fumaca_lex · som_lex · luz_simples_lex |
| Modificador | ATTR_MAG / ATTR_VIB / ATTR_VIVO | Fallback por atributo dominante | Magnético/a · Trepidante · Vivo/a | mag_lex · vibra_lex · bio_lex |
| Sufixo | ANOM_SINGUL / ANOM_QUIMERA / ANOM_PARASITA | Prio 92 / 90 / 88 (Peça Fundida) | do Colapso · Mutante · Parasita | colapso_lex · mutante_lex · parasita_lex |
| Sufixo | ANOM_VITRIF / ANOM_FRATURA / ANOM_CURTO | Prio 85 / 82 / 80 (Peça Fundida) | Vitrificado/a · Estilhaçado/a · em Curto | vitrif_lex · fratura_lex · curto_lex |
| Sufixo | ANOM_EMP / ANOM_LENTE | Prio 78 / 76 (Peça Fundida) | Ionizado/a · Ofuscante | ion_lex · ofusca_lex |
| Sufixo | ANOM_ESCORIA / ANOM_SONICO | Prio 74 / 72 (Peça Fundida) | de Escória (var.: Escorificado/a) · Uivante | escoria_lex · som_lex |
| Sufixo | REC_MK2 / ACAB_GAMBIARRA | Prio 68 (Recursão) / 60 (Gambiarra) | Mk-II · Remendado/a | recursivo_lex · gambiarra_lex |
| Sufixo | ORIG_COLONIA / ORIG_PIRATA / ORIG_SONDA | Prio 55 / 55 / 52 (Memória) | da Colônia Morta · de Corsário (var.: Corsário/a) · da Sonda Velha | colonia_lex · pirata_lex · sonda_lex |
| Sufixo | ORIG_ORBITAL / ORIG_CARGUEIRO / ORIG_CORP | Prio 50 / 48 / 45 (Memória) | Orbital · do Cinturão · Corporativo/a | orbital_lex · cinturao_lex · corp_lex |

As prioridades das 10 anomalias seguem a ordem em que as falhas dão nome à fusão ([reações](reacoes-fusao.md)). O id de cada núcleo é a palavra em maiúsculas, sem acento: `GELADEIRA`, `DINAMO`, `ORGAO`. Nenhum id muda depois de publicado.

## 15 exemplos para teste

| # | Nome | Decisão |
|---|---|---|
| 1 | Geladeira de Fumaça Orbital | Núcleo=Geladeira (F) · ATTR_FRIO [bloqueado: colisão frio_lex] → vence R10 (de Fumaça) · Sufixo=ORIG_ORBITAL (p=50) |
| 2 | Chaleira de Reator da Sonda Velha | Núcleo=Chaleira (F) · Mod=R05 (de Reator) · Sufixo=ORIG_SONDA (p=52) com contração de + a → da |
| 3 | Hipercanhão Eletromagnético Remendado | Núcleo=Canhão (M) · Pref=HIPER (aglutinado) · Mod=R11 (flex. M) · Sufixo=ACAB_GAMBIARRA (p=60 > ORIG_PIRATA 55) |
| 4 | Escultura Nebular Mutante | Núcleo=Escultura (F) · Mod=R15 · Sufixo=ANOM_QUIMERA (p=90 > ORIG_COLONIA 55) |
| 5 | Protorreator Supercondutor Corporativo | Núcleo=Reator (M) · Pref=PROTO (duplica r) · Mod=R03 (flex. M) · REC_MK2 [bloqueado: recursivo_lex] → ORIG_CORP (p=45) |
| 6 | Incubadora Metânica da Colônia Morta | Núcleo=Incubadora (F) · Mod=R07 (flex. F) · Sufixo=ORIG_COLONIA (p=55) com contração da |
| 7 | Órgão a Vapor Orbital | Núcleo=Órgão (M) · Mod=R02 (a Vapor) · Sufixo=ORIG_ORBITAL (p=50) |
| 8 | Minilanterna Bioluminescente do Cinturão | Núcleo=Lanterna (F) · Pref=MINI (≤ 2 peças) · Mod=R06 · Sufixo=ORIG_CARGUEIRO (p=48) com contração do |
| 9 | Crioturbina de Indução Corsária | Núcleo=Turbina (F) · Pref=CRIO · Mod=R04 (de Indução) · Sufixo=ORIG_PIRATA [anti-cacofonia: troca de Corsário → Corsária (flex. F)] |
| 10 | Condensador Eletrostático Estilhaçado | Núcleo=Condensador (M) · Mod=R12 (flex. M) · Sufixo=ANOM_FRATURA (p=82 > ORIG_CORP 45, flex. M) |
| 11 | Cronomonólito de Arco Solar do Colapso | Núcleo=Monólito (M) · Pref=CRONO (singularidade) · Mod=R08 · Sufixo=ANOM_SINGUL (p=92) com contração do |
| 12 | Termomorteiro Fétido Vitrificado | Núcleo=Morteiro (M) · Pref=TERMO · ATTR_CAL [bloqueado: calor_lex] → ATTR_FED (flex. M) · Sufixo=ANOM_VITRIF (p=85, flex. M) |
| 13 | Neoestufa Isotópica Parasita | Núcleo=Estufa (F) · Pref=NEO (2 peças fundidas) · Mod=ATTR_RAD (flex. F) · Sufixo=ANOM_PARASITA (p=88) |
| 14 | Pseudossirene Ressonante em Curto | Núcleo=Sirene (F) · Pref=PSEUDO (duplica s) · Mod=R09 · Sufixo=ANOM_CURTO (p=80 > ACAB_GAMBIARRA 60) |
| 15 | Trambolho Fétido Remendado | Núcleo=Trambolho (M) (fallback SUCATA_INDEFINIDA) · Mod=ATTR_FED (flex. M) · Sufixo=ACAB_GAMBIARRA (p=60 > ORIG_CARGUEIRO 48) |

---
Origem: [gramática](../../pesquisa/1-motor/4.4-gramatica-de-nomes.md) · [razões](../../pesquisa/1-motor/3-avaliacao-e-nomes.md)
