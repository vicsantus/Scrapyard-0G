# Idiomas (i18n)

Decisão de Victor em 27/12/2026: a arquitetura já nasce para vários idiomas. Português primeiro, inglês já incluído, outros depois. Nenhum dossiê trata disso; as regras abaixo decorrem da decisão.

## Regras

1. **`engine/` não produz frase.** Devolve identificadores: `R05`, `REFRIGERACAO`, `ANOM_VITRIF`, `ORIG_SONDA`. Texto existe só em `i18n/`.
2. **Todo texto visível vem de chave**, inclusive peças, clientes, crises, tutorial, erros e o card de resultado. Nada escrito direto no código da tela.
3. **Nome procedural é receita.** O save guarda as chaves escolhidas (`NomeRef` em [dados.md](../motor/dados.md)). Cada idioma tem sua gramática: ordem, gênero, contração e hífen mudam.
4. **Cartão e link levam identificadores.** Peça criada em português abre em inglês. Só o nome digitado pelo jogador viaja como texto.
5. **Determinismo não depende do idioma.** A escolha entre sinônimos (Geladeira ou Condensador) é sorteada pelo motor, antes do texto. Nunca use `localeCompare()` em `engine/`.
6. Números, datas e plurais com `Intl` (`NumberFormat`, `DateTimeFormat`, `PluralRules`), em `i18n/` ou `ui/`, nunca em `engine/`.
7. **Layout com folga:** o texto muda de tamanho entre idiomas; nada de largura fixa por palavra. A fonte bitmap precisa de acentos (á â ã à ç é ê í ó ô õ ú ü).
8. Nada de texto dentro de sprite. Placas e rótulos do mundo usam símbolo ou glifo.
9. Idioma inicial: o do navegador, se existir; senão inglês. Trocar nas opções recarrega a página sem perder a partida, como no Politia. Um arquivo por idioma; o tipo do dicionário português cobra no build a chave que faltar.
10. Ids nunca mudam depois de publicados: save e cartões antigos dependem deles.

## Nomes em português

Gramática e léxico em [nomes.md](../motor/nomes.md).

## Nomes em inglês

Aprovados na etapa 1. Usa as mesmas chaves e prioridades do português.

Molde: `[Sufixo adjetivo] [Modificador] [Prefixo+Núcleo] [Sufixo "of the..."]`. Sem gênero. O filtro de `lex` e o teto de 46 caracteres continuam: se passar, cai o sufixo. O filtro anti-cacofonia não é necessário. O prefixo cola no núcleo, com hífen se a vogal se repete (Cryo-organ, Mini-incubator).

| Slot | Chave → inglês |
|---|---|
| Prefixo | CRONO Chrono- · NEO Neo- · PSEUDO Pseudo- · HIPER Hyper- · PROTO Proto- · CRIO Cryo- · TERMO Thermo- · BIO Bio- · MINI Mini- |
| Núcleo | REFRIGERACAO Fridge, Condenser, Minibar · ILUMINACAO Lantern, Beacon, Floodlight · GERADOR_ENERGIA Reactor, Dynamo, Battery, Kettle · PROPULSOR Thruster, Turbine, Catapult · MUSICA_ALERTA Organ, Siren, Horn · ARMA_IMPROVISADA Cannon, Rifle, Mortar · BIOCULTIVO_SUPORTE Incubator, Greenhouse, Digester · ARTE_BIZARRA Sculpture, Totem, Monolith · SUCATA Contraption · BOMBA Bomb, Firecracker, Detonator |
| Modificador | R01 Thermoelectric · R02 Steam · R03 Superconducting · R04 Induction · R05 Reactor · R06 Bioluminescent · R07 Methane · R08 Solar-Arc · R09 Resonant · R10 Smoke · R11 Electromagnetic · R12 Electrostatic · R13 Gyroscopic · R14 Spore · R15 Nebular · R26 Orbiting · ATTR_RAD Isotopic · ATTR_CAL Plasma · ATTR_FED Rancid · ATTR_FRIO Cryogenic · ATTR_ENER_POS Electric · ATTR_ENER_NEG Hungry · ATTR_GRAV_POS Heavy · ATTR_GRAV_NEG Floating · ATTR_UMID Soggy · ATTR_FUM Smoking · ATTR_BAR Noisy · ATTR_BRILHO Gleaming · ATTR_MAG Magnetic · ATTR_VIB Rattling · ATTR_VIVO Living |
| Sufixo antes | ANOM_QUIMERA Mutant · ANOM_PARASITA Parasitic · ANOM_VITRIF Vitrified · ANOM_FRATURA Shattered · ANOM_CURTO Shorted · ANOM_EMP Ionized · ANOM_LENTE Blinding · ANOM_ESCORIA Slagged · ANOM_SONICO Howling · ACAB_GAMBIARRA Patched-Up · ORIG_PIRATA Corsair · ORIG_ORBITAL Orbital · ORIG_CORP Corporate |
| Sufixo depois | ANOM_SINGUL of the Collapse · REC_MK2 Mk II · ORIG_COLONIA of the Dead Colony · ORIG_SONDA of the Old Probe · ORIG_CARGUEIRO of the Belt |

Os mesmos 15 exemplos: 1 Orbital Smoke Fridge · 2 Reactor Kettle of the Old Probe · 3 Patched-Up Electromagnetic Hypercannon · 4 Mutant Nebular Sculpture · 5 Corporate Superconducting Protoreactor · 6 Methane Incubator of the Dead Colony · 7 Orbital Steam Organ · 8 Bioluminescent Minilantern of the Belt · 9 Corsair Induction Cryoturbine · 10 Shattered Electrostatic Condenser · 11 Solar-Arc Chronomonolith of the Collapse · 12 Vitrified Rancid Thermomortar · 13 Parasitic Isotopic Neogreenhouse · 14 Shorted Resonant Pseudosiren · 15 Patched-Up Rancid Contraption.

## Peças em inglês

Aprovadas na etapa 3. O texto vive em `src/i18n/en.ts`; a chave é `peca.01` a `peca.24` e `fundida.R16` a `fundida.R25`.

1 Cracked Collimator Barrel · 2 Leaking Plasma Cell · 3 Taped-Up Grip · 4 Magnetic Trigger Coil · 5 Oxidized Spiral Antenna · 6 Resonant Audio Tube · 7 Captive Memory Black Box · 8 Damp Sealed Casing · 9 Cryogenic Cooling Coil · 10 Loose-Piston Compressor · 11 Prismatic Stasis Stabilizer · 12 Moldy Drip Tray · 13 Miscalibrated Levitation Rotor · 14 UV Grow Lamp · 15 Symbiotic Spore Bulb · 16 Tampered Spray Tank · 17 Living Combustion Ventricle · 18 Bio-Voltaic Gland · 19 Clogged Exhaust Gill · 20 Makeshift Relief Valve · 21 Dense Obsidian Slab · 22 Bronze Harmonic Lock · 23 Precursor Isotope Core · 24 Cryostatic Containment Seal.

Fundidas: R16 Vitrified Thermo-Arc Core · R17 Crystallized Shorted Relay · R18 Shattered Bithermal Prism · R19 Pulsing Isotopic Chimera · R20 Gravitational Collapse Nodule · R21 Fetid Parasite Spore · R22 Smoldering Slag Block · R23 Howling Fractured Tuning Fork · R24 Ionized Pulse Coil · R25 Vitrified Solar Lens.
