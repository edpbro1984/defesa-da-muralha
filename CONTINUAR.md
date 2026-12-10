# CONTINUAR — como outra conta Hark assume o Defesa da Muralha

Cole na nova conversa: **"Leia o CONTINUAR.md do Defesa da Muralha e continue o projeto de onde parou."**

## 1. Onde está tudo
- Pasta de trabalho (Hark): `/workspace/work/ddm` (ainda **não publicado**: nada foi enviado ao GitHub).
- Quando o Edson pedir para publicar: repositório sugerido `edpbro1984/defesa-da-muralha` (GitHub Pages pela raiz do `main`), endereço `https://edpbro1984.github.io/defesa-da-muralha/`. O app Hark GitHub faz push, mas **não cria repositório novo** (criar pelo navegador, como nos outros jogos).
- Como usar na live: `ORIENTACOES.md`.

## 2. Como o código está organizado (sem build, é só editar e subir)
| Arquivo | O que tem |
|---|---|
| `index.html` | HTML + CSS. Tela de entrada (`#entry`), painel ⚙ (`#panel`), botão `#gear`, bolinha `#connDot`, barra de teste (`#testbar`, `data-tb`), botão 🤖 (`#simBtn`). **Visual e comportamento copiados do Luna vs Bolt (lvb-v31)**. Carrega o Three.js como módulo (`js/three.module.min.js?v=1`, sem CDN) e os scripts clássicos com `?v=1` |
| `js/live.js` | **Copiado do Luna vs Bolt**: Euler Stream (texto + binário pelo SDK), TikFinity, tela de entrada, painel, histórico de presentes (`ddm-gifts`), log, tela cheia, tela acesa, **Sair do jogo**. Só os callbacks mudaram: chama `DDM.onChat/onGift/onLike/onJoin/onFollow/onShare`. Lê o @/chave de `ddm-eu` (ou, se não houver, de `mvmEU`, o mesmo do Luna vs Bolt) e salva em `ddm-eu` |
| `js/audio.js` | som WebAudio sintetizado (motor do Guerra de Cores): `sfx(nome)` e música em loop (`musicTick`) |
| `js/scene.js` | **cenário 3D** (`SCN_LOAD()` → `SCN.build`): texturas pintadas em canvas (pedra, rocha, terra, madeira, arame, rachadura, céu com nuvens/raios/montanhas), penhascos (`faceX`), planaltos, chão do cânion com caminho sinuoso, muralha em 3 degraus (`WALL`), contrafortes, torres, ameias (instanciadas, quebram com dano), escadas, andaimes, caixotes/barris/sacos, torres de vigia, holofotes, radar, muralha na borda com torres, vilas, escadas em zigue-zague, cabanas, casamatas, pontes de corda, trincheira, bunkers, pedras, barreiras instanciadas (`BAR`), minas, rachaduras, névoa. Tudo em lotes (`Batch`) para poucas chamadas de desenho |
| `js/game.js` | o jogo: CONFIG (`HORDA=.95`, `ondaT`, `WEAPONS`, `PATENTES`, `TIERS` dos presentes, `ZT` zumbis), QUALIDADE (`QLEV`, automática), malhas do jogo (soldados/armas/zumbis instanciados, chefe, traçantes, projéteis, jatos, drones), ARMAS FIXAS (`FW`, `addFixed`, `buildFixed`), PARTÍCULAS (`Parts`), JOGADORES (`getPlayer`, `placeSoldier`, `addXP`, `levelUp`, `reinforce`, bots `balanceBots`), ZUMBIS (`spawnZombie`, `updZombies`, barreiras, muralha), ONDAS (`firepower`, `startWave`, `updWaves`, `wallFalls`, `restartGame`), COMBATE (`fireSoldier`, `fireFixed`, `damageArea`), PRESENTES (`giftAttack` por faixa, `mineField`, `launchDrone`, `airStrike`), CÂMERA (`updCam`, `camEvent`), LAÇO (`frame`, `step`, `render`, `initGame`) |
| `js/hud.js` | HUD em canvas 2D: rótulos com nome/foto sobre os soldados, topo (onda, zumbis, muralha, defensores, recorde, dicas), **cartão de quem mandou** e **faixa dos PRESENTES** (os dois copiados do Guerra de Cores: `giftBanner/updGiftBanner/drawGiftCard` e a faixa em `drawBottom`), ranking, combo, faixa central, tela de derrota. Também: eventos da live (`onChat/onLike/onGift`, combos do TikTok pela diferença da contagem), opções do painel, barra de teste (`testKey`), simulação (`autoSim`) e a partida (`boot`) |
| `sw.js` | cache offline. Prefixo **`ddm-`**, versão `ddm-v1`. Só apaga caches que começam com `ddm-` (todos os jogos dividem edpbro1984.github.io). **Suba a versão a cada publicação** e também o `?v=N` no index.html |
| `manifest.json`, `icon-192.png`, `icon-512.png` | app instalável (ícones gerados: muralha em degraus no cânion) |
| `tools/teste.py` | teste automático (Chromium headless, WebGL via swiftshader): modo teste, público, todos os presentes, combos, chefe, dano e queda da muralha, prints |
| `tools/balanco.py` | simula vários minutos de partida sem desenhar e imprime onda/muralha/barreiras/poder (para ajustar a dificuldade) |

localStorage: `ddm-set` (opções), `ddm-eu` (@ e chave), `ddm-gifts` (histórico), `ddm-recorde`, `ddm-recorde-nome`.

## 3. Comandos exatos
```bash
cd /workspace/work/ddm
# conferir sintaxe
for f in js/audio.js js/scene.js js/game.js js/hud.js js/live.js; do node -e "new Function(require('fs').readFileSync('$f','utf8'))" && echo "$f ok"; done
# testar (instalar uma vez: pip install --user playwright && python3 -m playwright install chromium && python3 -m playwright install-deps chromium)
python3 tools/teste.py /workspace/work/ddm_shots      # demora ~3 min (o swiftshader é lento); rode em segundo plano se o shell limitar 120 s
python3 tools/balanco.py 10 10 0                      # 10 jogadores, 10 min de jogo, sem curtidas
```
Teste manual no PC: `python3 -m http.server 8000` na pasta e abrir `http://localhost:8000/?teste` (já entra no modo teste).
Atalhos do teste: J, P, L, U, 1–5, B, W, F, N, A (ver ORIENTACOES.md). Ganchos de depuração: `window.__fast=4` (acelera a simulação), `window.__camHold=0` (trava a câmera no centro; 24 = esquerda, 72 = direita), `CAM.front=4.2` (vista de frente).

## 4. O que o dono pediu (resumo)
Jogo cooperativo 3D (Three.js) em pé 9:16, cenário **muito parecido** com as 2 imagens de referência (muralha em degraus com contrafortes fechando um cânion; penhascos com escadas, cabanas, torres; arame farpado, ouriços tchecos, trincheiras, bunkers; vila no alto; pontes de corda; holofotes, radar), **só armas modernas** (nada de catapulta, bola de demolição, canhão antigo ou antiaéreo). Visual pintado e quente, sem pixel. Câmera no centro da muralha girando 180° (não 360°). Comentário entra, curtida = tiro + XP + reforço com o nome, presentes por faixa de moedas com combos, patentes, armas que mudam a cada 2 níveis, pisos (chão 1–6, piso 2 a partir do 7, topo com Comandante no 13), horda = 95% do poder de fogo, bots que somem quando entra gente, muralha com rachaduras e queda com ranking/recorde e reinício em ~15 s. **Tela de entrada e ajustes copiados do Luna vs Bolt**; os dois cards (faixa de presentes e cartão de doador) copiados do Guerra de Cores. Todo texto em pt-BR, **nenhum texto pedindo presente**, sw.js só mexe nos caches `ddm-`.

## 5. Estado — checklist
### v1 — feito (10/12/2026)
- [x] Cenário 3D procedural completo (ver tabela acima), névoa, sol quente, sombras só em Ultra/Alta
- [x] Qualidade automática: começa em Ultra, desce se ficar abaixo de ~45 fps (Ultra → Alta → Média → Leve)
- [x] Soldados 3D (capacete, colete, arma por nível), nome + foto em cima; bots sem nome; reforços de paraquedas
- [x] Zumbis comuns/corredores/brutamontes instanciados com pernas animadas; chefe mutante a cada 5 ondas
- [x] Barreiras com vida (arame → ouriços → sacos de areia), recuo para a trincheira, ataque à muralha
- [x] Armas fixas: torretas e morteiros (piso 1, sempre), super metralhadoras (piso 2, nível 7), obuseiros + lançador de foguetes (topo, nível 13); presente liga arma desligada por alguns segundos
- [x] 5 faixas de presente com dano fixo + efeitos (rajada .50, morteiros, obuseiros/mísseis/minas, bateria completa com drones e holofotes, ataque supremo com jatos e câmera lenta); combos x5/x10/x15/x20
- [x] Horda = 95% do poder de fogo (sem bots), recalculada a cada onda; `ondaT(w)=36+2,2·w` faz a pressão subir devagar
- [x] Rachaduras 75/50/25%, ameias quebrando, fumaça/fogo; queda com invasão da vila, top 3, recorde, reinício em 15 s
- [x] HUD, ranking (foto, nome, patente, dano), faixa de presentes e cartão de doador (Guerra de Cores)
- [x] Entrada/painel/botões/Sair/histórico de presentes (Luna vs Bolt), TikFinity, Euler
- [x] Som sintetizado + música; modo teste com barra e simulação
- [x] Teste headless: 0 erros de JS; prints em `/workspace/work/ddm_shots/`

### Pendências / ideias
- [ ] Testar no Galaxy A17 de verdade (fps, tamanho das letras, se o ranking fica atrás da interface do TikTok)
- [ ] Ajustar dificuldade depois da primeira live (`HORDA`, `ondaT`, `ZT[...].dps`, vida das barreiras em `resetBarriers`, `wallMax`)
- [ ] Confirmar os nomes dos presentes da faixa 500–999 (hoje “Pistola de dinheiro”, nome do Money Gun no Brasil)
- [ ] Publicar (criar repositório, Pages, subir; trocar `ddm-v1` e `?v=1` a cada atualização)

## 6. Próximo passo exato
Edson abrir no celular em modo teste (`?teste`) e dizer o que achou do cenário (comparar com as 2 imagens), do ritmo das ondas e do tamanho das letras. Ajustes visuais ficam no `js/scene.js` (cores das texturas em `texStone/texRock/texDirt/texSky`, formato do cânion em `cx/halfW/topH/faceX`, posições de torres/escadas/pontes no fim de `build`). Câmera: `updCam` no `js/game.js` (altura `py=84`, inclinação `-.38`, abertura `fov=80`, amplitude do giro `1.08` rad (±62°, total ~124° de varredura visível + abertura da lente ≈ 180° de cena), período `P=96` s).
