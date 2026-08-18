// ===================== BASE DE DADOS DO SISTEMA =====================
// Tudo aqui é editável pelo jogador dentro da ficha (itens custom podem ser
// adicionados livremente). Isto é só o conteúdo inicial pré-carregado.

const ATTR_ABBR = {forca:"FOR", destreza:"DES", constituicao:"CON", inteligencia:"INT", sabedoria:"SAB", carisma:"CAR"};

const SKILL_DEFS = {
  "Perícias": [
    ["Acrobacia","destreza"], ["Atletismo","forca"], ["Furtividade","destreza"], ["Prestidigitação","destreza"],
    ["Intuição","sabedoria"], ["Intimidação","carisma"], ["Persuasão","carisma"], ["Enganação","carisma"],
    ["Percepção","sabedoria"], ["Investigação","inteligencia"], ["Sobrevivência","sabedoria"],
    ["Adestrar Animais","sabedoria"], ["Atuação","carisma"],
  ],
  "Conhecimento": [
    ["Arcana","inteligencia"], ["História","inteligencia"], ["Religião","sabedoria"], ["Natureza","inteligencia"],
    ["Medicina","sabedoria"], ["Nobreza e Realeza","inteligencia"],
  ],
  "Resistência": [
    ["Fortitude","constituicao"], ["Reflexo","destreza"], ["Vontade","carisma"],
  ],
  "Ofício": [
    ["Ferraria","inteligencia"], ["Carpintaria","inteligencia"], ["Alquimia","inteligencia"], ["Herbalismo","inteligencia"],
    ["Culinária","inteligencia"], ["Joalheria","inteligencia"], ["Couraria","inteligencia"], ["Alfaiataria","inteligencia"],
    ["Cartografia","inteligencia"], ["Vidraria","inteligencia"],
  ],
  "Idioma": [
    ["Comum",null], ["Élfico",null], ["Anão",null], ["Gigante",null], ["Infernal",null], ["Celestial",null],
    ["Dracônico",null], ["Silvestre",null], ["Abissal",null], ["Primordial",null], ["Bestial",null],
  ],
};

const SKILLS_BASE = SKILL_DEFS["Perícias"].map(s=>s[0]);
const SKILLS_KNOWLEDGE = SKILL_DEFS["Conhecimento"].map(s=>s[0]);
const SKILLS_RESISTANCE = SKILL_DEFS["Resistência"].map(s=>s[0]);
const CRAFTS = SKILL_DEFS["Ofício"].map(s=>s[0]);
const LANGUAGES = SKILL_DEFS["Idioma"].map(s=>s[0]);

const WEAPON_TYPES = ["Espadas","Adagas","Machados","Martelos","Lanças","Cajados","Arcos","Bestas",
  "Armas de Fogo","Chicotes/Correntes","Desarmado"];

const DAMAGE_TYPES = {
  "Físico": ["Cortante","Perfurante","Contundente"],
  "Elemental": ["Fogo","Raio","Frio","Trovão","Veneno","Corrosão"],
  "Místico": ["Radiante","Profano","Psíquico"],
  "Outro": ["Verdadeiro"],
};

const MELEE_MOLDS = {
  "Ágil":      {dano:"1", props:["Leve","Arremessável","Furtiva"]},
  "Táctica":   {dano:"2", props:["Leve","Arremessável"]},
  "Longa":     {dano:"2", props:["Leve","Alcance"]},
  "Flexível":  {dano:"2 (3 c/ Versátil)", props:["Versátil"]},
  "Estendida": {dano:"2", props:["Pesada","Alcance"]},
  "Destrutiva":{dano:"3", props:["Pesada","Impacto"]},
};

const RANGED_MOLDS = {
  "Pequena": {dano:"1", props:["Leve","Munição","Furtiva"]},
  "Média":   {dano:"2", props:["Leve","Munição"]},
  "Longa":   {dano:"3", props:["Pesada","Munição"]},
  "Poderosa":{dano:"4", props:["Pesada","Munição","Impacto","Recarregar"]},
};

const SHIELD_MOLDS = {
  "Leve":            {defesa:1, nota:"Não ocupa a mão para itens leves; sem penalidade de movimento"},
  "Médio":           {defesa:2, nota:"Ocupa a mão; libera manobras de Escudo"},
  "Grande (Pavês)":  {defesa:3, nota:"Ocupa a mão; Pesado — exige Treinamento de Combate; -1 nível de deslocamento"},
};

const ARMOR_MOLDS = {
  "Leve":  {defesa:1, nota:"Sem penalidade de movimento ou Furtividade"},
  "Média": {defesa:2, nota:"-1 nível de desvantagem em Furtividade"},
  "Pesada":{defesa:3, nota:"Exige Treinamento de Combate; sem treino: -1 deslocamento e desvantagem em testes físicos"},
};

const CONDITIONS = [
  ["Caído","Ataques corpo a corpo contra o alvo têm vantagem. Não realiza ações complexas. Custa 1 PA para levantar."],
  ["Envenenado","1 nível de desvantagem em todos os testes, físicos e mentais."],
  ["Fraco","1 nível de desvantagem em testes físicos."],
  ["Desorientado","1 nível de desvantagem em testes mentais."],
  ["Cego","Falha automática em testes visuais; desvantagem em ataques."],
  ["Surdo","Falha automática em testes auditivos; desvantagem em Percepção auditiva."],
  ["Lento","Perde 1 nível de movimento (mínimo Curto)."],
  ["Encantado","Vê a origem do efeito como aliado próximo, cooperativo até sofrer dano ou o efeito acabar."],
  ["Incapacitado","Não pode agir."],
  ["Atordoado","Não pode agir nem se mover; falha automática em testes de Reflexo."],
  ["Agarrado","Não pode se mover até se soltar."],
  ["Amedrontado","Desvantagem em testes enquanto a fonte do medo estiver por perto."],
  ["Sangramento (mazela)","Dano igual ao valor no início do turno, até ser estancado."],
  ["Suprimido","Sempre o último na iniciativa; não realiza reações."],
  ["0 PV (morrendo)","Escolhe: última ação e morre, ou desmaia (recupera 1 PV no fim da cena). Dano enquanto desmaiado = morte."],
];

// ---------------- TRAÇOS DE ORIGEM ----------------
const ORIGIN_TRAITS = {
  "Tipo de Corpo": [
    ["Robustez",1,"PV Máximo +2"],
    ["Porte Poderoso",1,"Tamanho Médio, mas conta como Grande para empurrar/agarrar/carregar. (Banido: Pequeno Porte, Corpo Volumoso)"],
    ["Corpo Volumoso",2,"Tamanho Grande. (Banido: Porte Poderoso, Pequeno Porte)"],
    ["Pele de Pedra",2,"Resistência 1 a dano físico não-mágico"],
    ["Regeneração Menor",2,"Recupera 1 PV no início do turno se tiver ≥1 PV (não com dano contínuo ativo)"],
    ["Membros Longos",3,"Alcance de golpes corpo a corpo +1 nível de distância"],
  ],
  "Movimentação": [
    ["Escalada Ágil",1,"Deslocamento de Escalada = deslocamento terrestre"],
    ["Pés Ágeis",2,"Ignora Terreno Difícil"],
    ["Velocista",2,"Deslocamento padrão sobe 1 nível"],
    ["Anfíbio",1,"Respira debaixo d'água; deslocamento de Natação = terrestre"],
    ["Planar",2,"Sem dano de queda; move-se horizontalmente ao cair"],
    ["Voo",2,"Ganha deslocamento de Voo. (Requer: Planar — custo total 4)"],
    ["Movimentação Ágil",1,"Passa pelo espaço de criaturas maiores como Terreno Difícil"],
  ],
  "Membros Especiais": [
    ["Cauda Preênsil",2,"Segura itens leves ou se pendura com a cauda"],
    ["Membros Adicionais",2,"Par extra de braços menores; +1 ação de interação por turno"],
  ],
  "Armas Naturais": [
    ["Garras/Presas/Chifres",1,"Ataque desarmado +1 dano, usa Força ou Destreza"],
    ["Mordida/Ferrão Venenoso",2,"Ataque desarmado aplica Envenenado, 1x por descanso curto"],
    ["Espinhos",1,"Inimigo que te acerta corpo a corpo sofre 1 de dano físico de retaliação"],
    ["Cuspe/Disparo Natural",2,"Ataque natural à distância (curto alcance), dano igual a Garras/Presas/Chifres"],
    ["Carapaça/Escamas",2,"+1 de Defesa natural, mesmo sem armadura"],
    ["Arma de Sopro",3,"Ataque natural em área (cone curto), 1x/descanso curto. Escolha o dano (Fogo, Frio, Raio, Trovão, Veneno ou Corrosão)"],
  ],
  "Traços Sociais": [
    ["Espécie Selvagem",1,"Comunica-se com um tipo de animal; fluente nessa 'língua'"],
    ["Culturado",1,"+6 PP distribuídos em 3 idiomas novos"],
    ["Poliglota Nato",2,"Aprende idiomas na metade do tempo/custo; comunicação rudimentar com qualquer criatura inteligente"],
    ["Língua de Prata",1,"1x/descanso longo: vantagem em Persuasão, Enganação ou Intimidação"],
    ["Intuição Apurada",1,"1x/descanso longo: vantagem em Intuição para detectar mentira"],
    ["Empatia Animal",1,"Sente emoções básicas de animais não-hostis"],
  ],
  "Adaptação": [
    ["Visão Aguçada",1,"Vantagem em Percepção visual e para notar ilusões. (Banido: Sensibilidade à Luz)"],
    ["Visão Noturna",1,"Enxerga na penumbra como luz clara. (Banido: Sensibilidade à Luz)"],
    ["Visão Noturna Superior",1,"Visão noturna +1 nível de distância. (Requer: Visão Noturna)"],
    ["Faro Aguçado",1,"Vantagem em Percepção olfativa e rastreio"],
    ["Ouvido Absoluto",1,"Vantagem em Percepção auditiva; identifica passos. (Banido: Audição Ruim)"],
    ["Sentido Sísmico Menor",1,"Detecta criaturas em contato com o solo a curta distância"],
    ["Resistência Elemental",1,"Escolhe 1 dano elemental; Resistência 1. (Banido: Fraqueza Elemental do mesmo tipo)"],
    ["Resistência Radiante",1,"Resistência 1 a dano Radiante. (Banido: Fraqueza Radiante)"],
    ["Imunidade a Toxinas",1,"Vantagem contra veneno + Resistência a Veneno 1"],
    ["Estômago de Ferro",1,"Imune a doenças alimentares comuns; vantagem contra os demais"],
    ["Adaptado à Natureza",2,"Imune a penalidades de ambientes selvagens hostis"],
    ["Camaleão",2,"Vantagem em Furtividade em ambiente natural"],
    ["Mateiro",2,"Dobro de comida ao Forragear; nunca se perde em ambiente natural"],
  ],
  "Gerais": [
    ["Aumento de Atributo",2,"+1 ponto para distribuir em qualquer atributo"],
    ["Pulso de Mana",1,"Mana máxima +1"],
    ["Memória Eidética",1,"Lembra com perfeição o que viu/leu; vantagem em Investigação para detalhes visuais"],
    ["Curiosidade Insaciável",1,"+2 PP em Perícias de Conhecimento; limite de nível +1 nelas"],
    ["Ofício Mestre",1,"+2 PP para gastar em Ofícios"],
    ["Especialista em Ofício",1,"+1 PP em um Ofício à escolha"],
    ["Engenhosidade Superior",1,"+1 PP em um Ofício; limite de nível desse Ofício +1"],
    ["Mestre de Armadilhas",1,"Vantagem em Investigação (notar) e Prestidigitação (desarmar) armadilhas"],
    ["Cozinheiro de Campo",1,"Descanso curto: refeição dá +2 PV temporário para até 4 aliados"],
    ["Mãos de Anjo",2,"Vantagem em Medicina; +2 PV ao usar kit médico"],
    ["Sono Leve",2,"Acorda automaticamente se hostil se aproximar; sem penalidade no turno em que acorda"],
    ["Transe",2,"Descansa em 4h, permanecendo consciente"],
    ["Recuperação Rápida",2,"Recupera o dobro de PV em descanso"],
    ["Determinação",1,"1x/combate, com metade da vida ou menos: vantagem em 1 teste de ataque ou atributo"],
  ],
  "Negativos": [
    ["Fragilidade",-1,"PV Máximo -2"],
    ["Perna Curta",-1,"Deslocamento cai 1 nível (mínimo Corpo a corpo)"],
    ["Pequeno Porte",-1,"Tamanho Pequeno. (Banido: Porte Poderoso, Corpo Volumoso)"],
    ["Desajeitado",-1,"1 nível de desvantagem em Furtividade e Acrobacia"],
    ["Levantada Pesada",-1,"Levantar de Caído custa 2 PA em vez de 1"],
    ["Metabolismo Lento",-2,"Reduz em 1 qualquer cura recebida"],
    ["Metabolismo Acelerado",-2,"Consome o dobro de ração/água por dia; fome/sede dão o dobro de exaustão"],
    ["Sensibilidade à Luz",-2,"Desvantagem em ataques e Percepção sob luz solar direta"],
    ["Pele Molhada",-2,"Precisa hidratar a pele diariamente ou sofre penalidades de sede"],
    ["Audição Ruim",-1,"Desvantagem em Percepção auditiva"],
    ["Sono Pesado",-1,"Desvantagem para acordar com barulho; só 1 PA no primeiro turno acordado"],
    ["Estômago Fraco",-2,"Desvantagem contra veneno ingerido e doença"],
    ["Anêmico",-3,"Desvantagem para estabilizar sangramento; dobro do tempo pra recuperar PV em descanso curto"],
    ["Mãos Trêmulas",-1,"-2 em ataques à distância e testes de perícia manual fina"],
    ["Inocente Demais",-1,"Desvantagem em Intuição para notar mentiras"],
    ["Medroso",-1,"Desvantagem em Vontade contra medo"],
    ["Mente Amaldiçoada",-2,"Desvantagem em Vontade; Vulnerabilidade Psíquica 1"],
    ["Fobia",-2,"Escolhe uma fobia; desvantagem em ataque/Percepção perto da fonte"],
    ["Analfabeto",-2,"Não lê nenhum idioma; falha automática em leitura"],
    ["Cegueira Parcial",-2,"Desvantagem em testes que exigem visão. (Banido: Cegueira Total)"],
    ["Cegueira Total",-3,"Não enxerga; falha automática em testes visuais; imune à condição Cego"],
    ["Temerário",-1,"Defesa -2"],
    ["Sangue Frio",-1,"Desvantagem contra frio extremo; -1 deslocamento em ambiente gélido"],
    ["Sangue Quente",-1,"Desvantagem contra calor extremo"],
    ["Fraqueza Radiante",-1,"Vulnerabilidade 1 a dano Radiante"],
    ["Fraqueza Sombria",-1,"Vulnerabilidade 1 a dano Profano"],
    ["Fraqueza Elemental",-1,"Vulnerabilidade 1 a um dano elemental à escolha"],
    ["Cicatriz de Guerra",-1,"PV Máximo -1; +2 em Intimidação"],
  ],
};

// ---------------- HABILIDADES DOS CAMINHOS ----------------
const PATH_ABILITIES = {
  "Combate": [
    ["Fúria",2,"Tronco","1 PA para ativar. +1 dano corpo a corpo. +1 RD para dano físico. Incapaz de manter concentração (sem conjurações). Termina ao fim da próxima rodada se, no seu turno, você não atacar ninguém e não tiver sido atingido desde o início do seu último turno."],
    ["Duelista",2,"Tronco","Ao ser alvo de golpe corpo a corpo, pode tentar Aparar em vez de usar a Defesa normal: 1d20, sucesso em 20 reduz o dano em 1. Recebe 3 aparadas garantidas por descanso longo (usos que não precisam do 20 natural)."],
    ["Postura Marcial",2,"Tronco","Desbloqueia o uso de Posturas."],
    ["Manobrista",1,"Tronco","Desbloqueia manobras extras de arma e manobras gerais de Combate."],
    ["Punhos Disciplinados",2,"Tronco","Ataque desarmado +1 dano, pode usar Destreza. Conta como Leve. Desbloqueia manobras desarmadas."],
    ["Postura: Ofensiva",1,"Postura","+1 dano corpo a corpo; 1º ataque do turno ignora desvantagem de repetição. -2 Defesa."],
    ["Postura: Defensiva",1,"Postura","+2 Defesa. Se não atacar, ganha reação de contra-ataque contra o 1º erro sofrido."],
    ["Postura: Precisão",1,"Postura","Ataques à distância ignoram a 1ª desvantagem de repetição. Crítico aplica -1 Defesa no alvo (cumulativo)."],
    ["Postura: Dupla",1,"Postura","Sem penalidade na mão inábil; arma secundária sem penalidade extra de repetição. -1 Defesa."],
    ["Ataque Extra",3,"Geral","1x/turno, ataque adicional sem PA e sem penalidade de repetição."],
    ["Surto de Ação",2,"Geral","1x/descanso curto: +1 PA no turno."],
    ["Recuperar Fôlego",2,"Geral","1x/descanso curto: recupera PV = 2 + Constituição."],
    ["Indomável",2,"Geral","1x/descanso longo: remove 1 nível de desvantagem de um teste já rolado."],
    ["Defletir Mísseis",2,"Geral","Reação: reduz em 2 o dano de ataque à distância."],
    ["Golpes Brutais",2,"Geral","Críticos corpo a corpo causam +1 dano adicional."],
    ["Treinamento de Combate",1,"Geral","Proficiência com Armaduras Pesadas e Escudos."],
    ["Adrenalina Pura",2,"Geral","1ª rodada: +1 deslocamento, +2 Defesa. Pode gastar 1 exaustão para agir primeiro."],
    ["Investida",2,"Geral","Mover em linha reta antes de atacar: +1/+2/+3/+4 dano (Curto/Médio/Longo/Muito Longo)."],
    ["Ataque Coordenado",1,"Geral","Reação (1 PA): concede vantagem ao ataque de aliado contra alvo adjacente a você."],
    ["Corpo Rígido",2,"Geral","1x/combate, reação: reduz em 2 o dano sofrido."],
    ["Presença Imponente",1,"Geral","Reação: força inimigo adjacente a te atacar."],
    ["Arremesso Titânico",1,"Geral","Vantagem para arremessar; ataques de arremesso +1 dano."],
    ["Fúria Animal: Lobo",1,"Sub-Fúria","Repetível (uma vez por fera). Aliados atacando seu alvo ganham vantagem no 1º ataque da rodada."],
    ["Fúria Animal: Urso",1,"Sub-Fúria","Repetível (uma vez por fera). A redução de dano da Fúria vale para todos os tipos, não só físico."],
    ["Fúria Animal: Águia",1,"Sub-Fúria","Repetível (uma vez por fera). Ao ativar a Fúria, ganha uma ação de movimento grátis. Pode ativar a Fúria como reação fora do turno, sendo o próximo a agir (se ainda não agiu) ou o primeiro na próxima rodada."],
    ["Frenesi",1,"Sub-Fúria","Requer Fúria. Ao ativar a Fúria, pode entrar em Frenesi: imune a Encantado/Amedrontado (entrar em Fúria em Frenesi encerra essas condições); seu primeiro golpe a cada rodada dá +1 dano."],
    ["Crítico/Aparada",1,"Sub-Duelista","Requer Duelista. Aparar com 20 no dado garante um crítico no seu próximo ataque corpo a corpo bem-sucedido. Um crítico bem-sucedido concede de volta 1 aparada garantida."],
    ["Vantagem na Aparada",1,"Sub-Duelista","Requer Duelista. Rola 2d20 em vez de 1 ao testar Aparada."],
    ["Aparada Aprimorada",1,"Sub-Duelista","Requer Duelista. A redução de dano das suas aparadas aumenta em 1."],
    ["Punho de Ferro",1,"Sub-Punhos","Ataque desarmado conta como Pesada além de Leve."],
    ["Passo do Vento",1,"Sub-Punhos","Após ataque desarmado, move-se 1 nível de distância grátis."],
    ["Palma Serena",1,"Sub-Punhos","Crítico desarmado aplica Desorientado, sem custo extra."],
    ["Fúria Contida",1,"Escola (Ofensiva)","Em Postura Ofensiva, críticos causam +1 dano adicional."],
    ["Muralha Viva",1,"Escola (Defensiva)","Em Postura Defensiva, contra-ataque também dá 1 PV temp se acertar."],
    ["Olho de Falcão",1,"Escola (Precisão)","Em Postura de Precisão, ataques à distância ignoram cobertura parcial."],
    ["Dança das Lâminas",1,"Escola (Dupla)","Em Postura Dupla, 1x/rodada ataca com as duas armas por 1 PA."],
  ],
  "Agilidade": [
    ["Ataque Furtivo",2,"Tronco","Ataque com vantagem (ou alvo indefeso/flanqueado) causa +1 dano adicional. Sem limite por turno (revisar em playtest)."],
    ["Instinto Furtivo",1,"Tronco","Desbloqueia manobras gerais de Agilidade."],
    ["Ação Ardilosa",2,"Manobra","0 PA, 1x/turno: Esconder-se, Desengajar ou Disparada grátis. Usos extras custam 1 exaustão."],
    ["Golpe Certeiro",1,"Manobra","+1 PA: se o ataque errar, pode rolar novamente uma vez."],
    ["Esquiva Sobrenatural",2,"Geral","Reação: reduz o dano de um ataque recebido pela metade."],
    ["Golpe da Sorte",3,"Geral","1x/descanso longo: transforma uma falha crítica em sucesso normal."],
    ["Instinto de Fuga",1,"Geral","Vantagem para evitar/escapar de Agarrado ou Imobilizado."],
    ["Mira de Elite",2,"Geral","Sem desvantagem ao atacar a longa distância."],
    ["Agilidade Oportunista",2,"Geral","Reação: ao errarem Ataque de Oportunidade contra você, mova-se Curto sem provocar de novo."],
    ["Golpe de Misericórdia",2,"Geral","Ataques contra alvos Caídos/Incapacitados causam +2 dano adicional."],
    ["Batedor",1,"Geral","+2 em Destreza para determinar quem age primeiro; não pode ser Suprimido no 1º turno."],
    ["Esquiva Fluida",1,"Geral","A ação Esquivar custa 0 PA."],
    ["Grito Intimidador",2,"Geral","1x/combate, 1 PA: inimigos em curto alcance testam Vontade ou ficam Amedrontados."],
    ["Movimentação Ágil",1,"Geral","Passa pelo espaço de criaturas maiores como Terreno Difícil."],
    ["Golpe Certeiro do Ladrão",1,"Sub","1x/descanso curto: Ataque Furtivo bem-sucedido também rouba um item pequeno."],
    ["Instinto Assassino",1,"Sub","Contra alvo que ainda não agiu no combate: +1 dano no Ataque Furtivo."],
    ["Toque Arcano",1,"Sub","Ataque Furtivo pode gastar 1 Mana para aplicar um truque conhecido, sem PA extra."],
  ],
  "Devoção": [
    ["Milagres",2,"Tronco","Acesso a efeitos ativos (milagres) das tags de Domínio da sua divindade. Usos por descanso; extras custam exaustão."],
    ["Juramento",2,"Tronco","Concede um dom/passiva fixa das tags de Domínio, condicionado a seguir o juramento à risca."],
    ["Golpe Divino (Smite)",1,"Manobra","Requer Domínio específico. Efeito varia conforme o Domínio."],
    ["Canalizar Divindade",2,"Geral","Efeito ativo ligado ao(s) Domínio(s) escolhido(s) — detalhar por Domínio."],
    ["Imposição de Mãos",2,"Geral","Pool de cura por toque, recarrega por descanso."],
    ["Aura de Domínio",2,"Geral","Efeito de área passivo ligado a um Domínio."],
    ["Sentir o Sagrado e o Profano",1,"Geral","Detecção de energia divina/profana nas proximidades."],
  ],
  "Arcanismo": [
    ["Feitiçaria (Feiticeiro)",2,"Tronco","Escolhe 1 elemento + 1 efeito grátis. Uso livre custando só PA, dentro do nível de liberação conhecido."],
    ["Conjuração Arcana (Arcanista)",2,"Tronco","Acesso a magias por nível de liberação (0-5), verbos base (Disparar, Irradiar, Mover, Persistir, Vincular, Concentrar), slots por nível."],
    ["Pacto (Bruxo)",2,"Tronco","Escolhe 1-2 Domínios do patrono; concede Boons (Feitiçaria, Criação, utilitários)."],
    ["Surto de Feitiçaria",2,"Geral","Estado poderoso do Feiticeiro; consome 1 mana/rodada."],
  ],
  "Conhecimento": [
    ["Expertise",1,"Geral","Dobra o bônus de nível em 1-2 perícias escolhidas."],
    ["Fiabilidade",1,"Geral","Não falha um teste de perícia abaixo de um valor mínimo."],
    ["Auxiliar",1,"Geral","Usar a ação Ajudar custa 0 PA, 1x/rodada."],
  ],
};

// Manobras de arma por propriedade
const WEAPON_MANEUVERS = {
  "Cortante":  [["Retalhar","+1 dano. Aplica Sangramento 1 (Fortitude nega)."]],
  "Perfurante":[["Penetrar","+1 dano. Ignora 2 pontos de Resistência a Dano e Defesa."]],
  "Contundente":[["Impactante","+1 dano. Fortitude ou é empurrado 1 nível de distância."]],
  "Leve": [
    ["Célere","+1 dano. Move-se 1 nível de distância grátis, antes ou depois."],
    ["Manobra Corporal","+1 dano. Reflexo/Fortitude ou fica Agarrado."],
    ["Ataque Preciso","+1 dano. +4 no teste de ataque."],
  ],
  "Pesada": [
    ["Ataque Brutal","+2 dano."],
    ["Ataque Debilitante","+1 dano. Fortitude ou fica Fraco por 1 rodada."],
  ],
  "Arremessável": [["Alcance Estendido","+1 dano. Alcance de arremesso +1 nível."]],
  "Furtiva": [["Golpe Furtivo","+1 dano. Vantagem no teste de ataque."]],
  "Alcance": [
    ["Interceptação (Reação)","Aliado em alcance Médio sofrendo ataque corpo a corpo: -1 desvantagem no atacante."],
    ["Ataque Amplo","Ataca gratuitamente um 2º alvo adjacente ao inicial."],
    ["Golpe Defensivo","+1 dano. +2 Defesa até o início do próximo turno."],
  ],
  "Impacto": [["Golpe Poderoso","+1 dano. Fortitude ou fica Desorientado por 1 rodada."]],
  "Recarregar": [["Recarga Rápida","+1 dano. Move-se 1 nível grátis durante a recarga, sem provocar oportunidade."]],
  "Escudo": [
    ["Guarda Sólida","+2 Defesa até o início do próximo turno."],
    ["Investida de Escudo","+1 dano. Fortitude ou é empurrado 1 nível."],
    ["Anteparo (Reação)","Redireciona dano de ataque contra aliado adjacente para você, reduzido em 1."],
  ],
};

const GENERAL_MANEUVERS = [
  ["Ataque Descuidado","+1 PA. Requer Fúria ativa. Vantagem em ataques até o próximo turno; -Defesa até o próximo turno."],
  ["Guardião","+1 PA, Reação. Impõe desvantagem ao ataque de um inimigo mirando aliado adjacente."],
  ["Proteger","+1 PA, Reação. Sofre o ataque no lugar de aliado adjacente."],
  ["Passos Atordoantes","+1 PA. Requer Punhos Disciplinados. Acerto desarmado: Fortitude ou Atordoado (ou consome Resiliência)."],
];

const DOMAINS_DIVINE = ["Luz","Cura","Proteção","Túmulo","Morte","Guerra","Lua","Natureza"];
const DOMAINS_MAGIC = ["Etherio","Elemental","Primordial","Profano","Radiante","Astral"];
const ARCANE_VERBS = ["Disparar","Irradiar","Mover","Persistir","Vincular","Concentrar"];
