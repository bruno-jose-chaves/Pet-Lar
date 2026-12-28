# Manual do painel Pet Lar

Versão 2.39 · atualizado em 28/12/2026

O painel Pet Lar é onde ficam os clientes, os pets, os orçamentos, a agenda e o dinheiro do negócio. Ele funciona no navegador do celular ou do computador, sem instalar nada.

**Endereço:** https://propostas.petlar.workers.dev

## Sumário

- [Primeiro acesso](#primeiro-acesso)
- [Níveis de acesso](#niveis-de-acesso)
- [Quem cuida (equipe)](#quem-cuida-equipe)
- [Tabela de preços](#tabela-de-precos)
- [Buscar](#buscar)
- [Telefone](#telefone)
- [Fichas dos pets](#fichas-dos-pets)
- [As abas](#as-abas)
- [Como fazer uma proposta](#como-fazer-uma-proposta)
- [Proposta com duas opções](#proposta-com-duas-opcoes)
- [Clientes com mais de um pet](#clientes-com-mais-de-um-pet)
- [Histórico por cliente](#historico-por-cliente)
- [Orçamentos importados](#orcamentos-importados)
- [Completar cadastros](#completar-cadastros)
- [Depois que o cliente responde](#depois-que-o-cliente-responde)
- [Propostas › A fazer e Aguardando](#propostas-a-fazer-e-aguardando)
- [Financeiro](#financeiro)
- [Cópia do banco](#cópia-do-banco)
- [Ordenar](#ordenar)
- [Filtros](#filtros)
- [Diário do pet](#diario-do-pet)
- [Área do tutor](#area-do-tutor)
- [Regras de preço](#regras-de-preco)
- [Dicas e dúvidas](#dicas-e-duvidas)

## Primeiro acesso

Em todo campo de senha (entrar, primeiro acesso, nova senha) tem um **olho** no canto: toque para ver o que digitou, toque de novo para esconder.

1. Alguém com nível **Administrador** libera o seu e-mail em **Configurações → Quem tem acesso**.
2. Abra o site, digite o e-mail, crie uma senha (mínimo de 6 caracteres) e toque em **Primeiro acesso**.
3. Chega um e-mail de confirmação. Toque no link.
4. Volte ao site e toque em **Entrar** com o e-mail e a senha.

Se esquecer a senha, digite o e-mail e toque em **Esqueci a senha**. Chega um link para criar uma nova.

**Jeito mais rápido (sem e-mail):** o Administrador cria uma **senha provisória** para a pessoa (veja abaixo, em Dicas e dúvidas). Ela entra com o e-mail e essa senha, e o painel pede na hora para ela criar a senha dela.

**No iPhone:** abra o site no Safari, toque em Compartilhar e depois em **Adicionar à Tela de Início**. O painel vira um ícone, igual a um app.

## Níveis de acesso

| Nível | Quem | O que pode fazer |
|---|---|---|
| **Administrador** | Bruno | Tudo. É o único que dá, muda e tira acessos. |
| **Gestora** | Larissa | Todo o negócio: propostas, valores, financeiro, Pix e configurações. Não mexe em acessos. |
| **Quem cuida** | Quem trabalha com a Pet Lar (ex.: a irmã da Larissa) | Só o que precisa para cuidar: **Agenda** com quem entra e sai, **Pets** com a ficha de cuidados e o primeiro nome do dono, e **A receber** com o que vai ganhar. **Não vê** telefone dos tutores, valores das propostas, clientes, financeiro nem o Pix. Só aparecem os serviços em que ela foi escalada. Endereço só nas visitas na casa do tutor. |
| **Assistente** | Uma ajudante, no futuro | A rotina dos pets: Hoje, Agenda, Pets e Tutores. Pode editar a ficha e a foto dos pets e o contato dos tutores. **Não vê** valores, propostas, financeiro nem o Pix: não abre Propostas › Aceitas nem cria ou duplica proposta. Na agenda e na ficha do tutor, só aparecem serviços confirmados. Tem **Mais → Fichas dos pets**. |

O banco de dados também aplica essas regras. Mesmo que alguém tente abrir uma tela escondida, os dados não chegam.

Para mudar o nível de alguém: **Configurações → Quem tem acesso**, escolha o nível na caixinha ao lado do nome. Sempre precisa existir pelo menos um Administrador.

Para corrigir **nome ou e-mail**: toque em **editar** ao lado da pessoa. Se trocar o e-mail, ela passa a entrar com o novo (toca em **Primeiro acesso** com o e-mail novo, ou você manda uma **senha provisória**). Os serviços e repasses dela continuam ligados. Seu próprio e-mail não dá para trocar por aqui.

## Buscar

A busca de **Propostas**, **Aceitas**, **Clientes** (tutores e pets), **Agenda** e **Financeiro** acha por:

| Você digita | Acha |
|---|---|
| Nome do tutor ou do pet | "Chloé" acha a proposta da Veronica |
| Sem acento | "veronica", "araujo" |
| Com uma letra errada | "Veronika", "Luis" |
| Telefone em qualquer formato | "996430203", "47 99643-0203", "+55 47 99643 0203" |
| Número da proposta | "PL-2026-112" |

Em **Clientes › Pets**, a busca fica sempre à mostra: ao digitar, a lista passa para **Todos** e procura em todos os pets.

## Telefone

Todo WhatsApp fica no formato **(47) 99999-9999**: o painel arruma quando você sai do campo e o banco garante ao salvar (tira +55, espaços e os caracteres invisíveis que vêm ao copiar do WhatsApp). Número de fora do Brasil fica como foi digitado. Os 102 telefones antigos foram padronizados em 24/12/2026.

## Fichas dos pets

Uma tela para completar as fichas dos pets das propostas aceitas, **um pet por vez**, como cartões. Abra por **Propostas → Aceitas**, **Clientes → Incompletos** (cartão "Completar as fichas dos pets") ou **Mais → Fichas dos pets**.

| Ação | O que faz |
|---|---|
| Arrastar para a **direita** ou **Preencher** | Abre só o que falta daquele pet. Botões rápidos: "Não toma remédio", "Nenhuma", "Ração 2x ao dia", "Tranquilo"… "Mostrar os outros campos" abre a ficha toda |
| Arrastar para a **esquerda** ou **Depois** | Pula para o próximo |
| **Pôr foto** | No cartão ou no formulário. Enquadra e salva na hora |
| Faltando / Todas | Só as incompletas, ou todas (para revisar) |

**Já ficaram aqui / Ainda não vieram:** botões para separar os pets que já tiveram um cuidado com vocês dos que só têm cuidado marcado. O cartão mostra **Tutor: nome** em destaque.

**Depois = fim da fila:** quem você pula vai para o fim e volta depois que você passar pelos outros. Fica lembrado enquanto o app estiver aberto. Quando só sobrarem os pulados, aparece **Ver as que deixei para depois**.

A ficha conta como completa com: foto, nome, raça, idade, porte (cão), alimentação, remédios, comportamento, limitações e veterinário. Primeiro aparecem os pets que estão ou vão ficar com vocês, depois os que já passaram. A barra no alto mostra quantas fichas estão completas.

## Quem cuida (equipe)

**Dar acesso:** Configurações → Quem tem acesso → coloque o e-mail e o nome, nível **Quem cuida**. A pessoa entra em propostas.petlar.workers.dev, toca em **Primeiro acesso** e cria a senha (ou você manda uma senha provisória).

**Escalar e combinar o pagamento:** no orçamento, a caixa **Quem cuida** (só você vê, não vai para o tutor):

| Campo | O que é |
|---|---|
| Pessoa | Quem vai cuidar. "Ninguém / a própria Larissa" deixa sem ninguém |
| Ela recebe | **Valor fixo (R$)** ou **% do total** |
| Quanto | O valor ou a porcentagem. Embaixo aparece quanto ela recebe e quanto fica para a Pet Lar |
| Recado para quem cuida | Aparece só para ela, no serviço |

Também dá para ver e mudar pelo resumo do serviço aceito (caixa **Quem cuida**), onde fica o botão **Marcar repasse como pago**.

**Pagar (Financeiro → Repasses):** cada pessoa tem uma **conta**:

| Linha | O que é |
|---|---|
| **Total combinado** | Tudo o que ela tem a receber: cuidados já feitos + os que ainda vão acontecer + reembolsos (Uber, ração, remédio) |
| **Já pago** | Os Pix que você mandou (botão **+ Adiantamento**), separado em "pelos cuidados já feitos" e "adiantado para os próximos" |
| **Falta pagar** | Total combinado − já pago. Se der negativo, aparece **Você pagou a mais** |

- Embaixo da tabela: quanto **já dá para mandar agora** (cuidados que terminaram) ou quanto você adiantou além do que ela já fez.
- **Quando pagar**: o que entra na conta em cada data. Cada cuidado entra no dia em que termina, e o que já foi adiantado vai abatendo ("R$ X já coberto pelo adiantado"). A última linha, **Total até dd/mm**, é igual ao Falta pagar.
- **Acertar R$ X**: depois de mandar o Pix, dá baixa em tudo da conta de uma vez e guarda esse Pix como "Pix do acerto de dd/mm" (já acertado), para o histórico ficar completo. Se você adiantou a mais, a sobra continua como crédito para os próximos.
- **Desde o início, você já pagou R$ X**: soma de tudo o que já foi para ela (Pix de adiantamento, Pix de acerto e reembolsos acertados).
- **Mandou um Pix?** Lance em **+ Adiantamento**. Não precisa marcar nada no cuidado: o Pix já abate da conta.
- **Situação de cada cuidado**: os Pix lançados vão cobrindo do cuidado que terminou antes para o que terminou depois. Cada um mostra uma barra e **100% pago** (verde), **N% pago · faltam R$ X** ou **a pagar**. Isso é automático: não precisa apertar nada. O botão **Paguei à parte** só aparece em quem não tem nada coberto. Quem cuida vê o mesmo na tela dela (**100% recebido**, **N% recebido · faltam R$ X**).
- **Pix lançados**: ficam juntos num bloco que abre ("16 Pix · de 16/12 a 27/12"). Eles já abatem dos cuidados; o **Acertar** só arquiva tudo em Já pago.
- **Paguei à parte** (num cuidado): só quando você pagou aquele cuidado com um Pix que **não** lançou como adiantamento. O painel guarda esse Pix no histórico. Se já tem Pix lançado, ele avisa antes, porque marcar os dois conta o mesmo dinheiro duas vezes.
- **Apagar** (num reembolso ou adiantamento em aberto): tira um lançamento feito por engano ou repetido. Não tem volta; o painel pergunta antes. Para fechar reembolsos e adiantamentos, use **Acertar**.
- **Pago à parte** (em **Já pago**): algo que foi lançado já pago, como o **Pacote 1** da Letícia (a ajuda inicial: 6 Pix de 25/11 a 13/12, R$ 348). Pix do mesmo pacote ficam juntos num bloco que abre. Não entra no que você deve; entra em "Desde o início" e no Por mês. Tem **Apagar**, não Desfazer.
- **Desfazer** (em **Já pago**) volta uma marcação. No "Paguei à parte", tira também o Pix que ele tinha guardado.
- **Por mês** (botão ao lado de **Conta agora**): quantos pets ela cuidou (cachorros e gatos), quantos cuidados, quanto ela ganhou e quanto recebeu de você, desde o início e mês a mês. Cada cuidado conta no mês em que termina. No fim de cada mês aparece o acumulado: quanto faltava pagar ou quanto você tinha adiantado. **Ver os cuidados** abre a lista do mês.
- Nada disso tem a ver com o pet ir embora: o painel vê pela data de fim quando o cuidado terminou.
- "Ainda vão acontecer" mostra os próximos cuidados dela (entram na conta quando terminarem).
- "Sem valor definido": escalada, mas sem valor combinado. Toque para definir.

**A receber da Letícia (quem cuida)** tem duas vistas: **Agora** (a conta de hoje, com cada cuidado em "100% recebido" ou "N% recebido · faltam R$ X" e os Pix num bloco) e **Por mês** (quanto ela recebeu em cada mês, quanto ganhou, quantos pets cuidou e o acumulado no fim do mês). A vista escolhida fica lembrada.

**Ela vê só o que vai receber**: o repasse dela, os reembolsos e adiantamentos dela. Nunca o valor que o cliente paga, nem o telefone do tutor. Em **A receber**, os dois números do alto são **Falta receber** e **Já recebido** (os Pix, mais o que já foi acertado). A Agenda abre com "Oi, (primeiro nome)!". Na ficha do pet aparece só o que está preenchido, com "Ainda sem: …" para o que falta e "Dúvida? Fale com a Larissa".

**Etiqueta e agenda por pessoa:** em **Hoje**, nas listas de propostas e na Agenda, cada serviço aceito tem a etiqueta de quem cuida (Larissa, quando ninguém foi escalado). Na **Agenda**, os botões **Todos · Larissa · (nome)** mostram o calendário de cada uma separado.

**Calendário:** na Agenda dela, os botões **Lista · Calendário**. O calendário mostra o mês com o número de pets em cada dia (bolinha verde = entra, terracota = sai); toque no dia para ver quem está. Setas mudam o mês.

**O que ela vê no celular:** Agenda (avisos "Entra hoje", "Sai hoje", "Entra amanhã", "Sai amanhã", o que está acontecendo hoje e os próximos), Pets (ficha: alimentação, remédios, comportamento, limitações, veterinário, aviso de reativo) e A receber (a receber e recebido no mês).

## Tabela de preços

Menu **Preços** (no computador, em cima; no celular, em **Mais**). Mostra a tabela que o gerador usa, por serviço, com exemplos de quanto fica por número de dias. Só Administrador e Gestora veem.

## As abas

| Aba | Para que serve |
|---|---|
| **Hoje** | O dia: um cartão por atendimento com o botão grande da visita, os próximos 7 dias (prévia; a lista toda fica na Agenda) e aniversários. Para a gestão, dois números (**Propostas em aberto** e **A receber**), um atalho para **Propostas › A fazer** e o aviso de cadastros incompletos. |
| **Propostas** | Tudo sobre orçamentos, em três seções no alto. **A fazer**: o que pede uma mensagem sua hoje (serviço chegando e cobrar resposta). **Aguardando**: enviadas que ainda não pedem ação (há pouco, adiadas e paradas). **Todas**: o histórico, com busca e botões por situação (Rascunho, Enviadas, Aceitas, Recusadas, Sem resposta). Cada proposta aparece em **um lugar só** entre A fazer e Aguardando. Proposta **aceita** abre como resumo do serviço; para mudar, **Editar proposta**. |
| **Clientes** | Três seções: **Tutores** (último serviço, quanto já contrataram, etiqueta "cliente fiel"), **Pets** (Com a gente agora, Próximos, Todos, com atalho Cães/Gatos) e **Incompletos** (o que falta preencher). A aba abre na última seção usada. A ficha do pet abre como perfil e a do tutor com WhatsApp, Nova proposta e Editar dados no alto. |
| **Agenda** | Calendário do mês com uma cor para cada serviço: **terracota = hospedagem**, **azul = visitas** (e pacotes), **verde = banho**. No celular, cada dia mostra o ícone e o número (🏠 2 = dois hospedados, 🚶 1 = uma visita). Toque no dia para ver quem é, com "chega", "vai embora", "1º dia" ou "último dia". O botão **Lista** mostra só os dias com serviço dos próximos 30 dias, um embaixo do outro. Dia com fundo rosado = alguma casa passou do limite de hóspedes (4 por casa). |
| **Financeiro** | Três botões no alto: **A receber** (quem deve, separado em Vencido, Vence nesta semana e Depois), **Recebido** (o que entrou no mês) e **Resumo** (como foi o mês). Detalhes em [Financeiro](#financeiro). |
| **Configurações** | Chave Pix, contato que sai no PDF, limite de hóspedes por casa (hoje 4), dias para lembrar propostas, acessos e senha. |
| **Como usar** | Este manual. |

No celular, a barra de baixo tem **Hoje, Propostas, Agenda, Clientes e Financeiro**. Configurações e Como usar ficam no botão **Mais** (que também tem o Sair). O número na aba Propostas é quantos orçamentos pedem cobrança agora.

Para quem não é administrador, o menu mostra só o que aquele nível pode usar.

## Como fazer uma proposta

Toque em **+ Nova proposta** (na tela Hoje, em Propostas ou na ficha do tutor).

1. **Cliente.** Comece a digitar o nome. Se o tutor já existe, ele aparece na lista: toque e os pets dele entram sozinhos. Se é novo, continue digitando. Ele é cadastrado ao salvar. Escolha a cidade do atendimento: fora de Balneário Camboriú entra o deslocamento.
2. **Pets.** Nome, espécie, raça, idade, porte e foto. Toque em **+ pet** para incluir outro. Sem foto, a proposta usa uma patinha.
   - **Espécie:** Cão, Gato ou **Exótico** (pássaro, peixe, hamster, coelho…). No exótico, o campo Raça vira **Qual bicho?** (ex.: calopsita) e não tem porte nem passeio.
   - **Passeio** só aparece para cães que passeiam. Com gato ou exótico, a proposta não fala de passeio.
   - **Achar o cliente:** ao digitar o nome, cada sugestão mostra os pets dele ("Sabrina · Bento"). Também dá para começar pelo **WhatsApp**: digite 4 números ou mais no campo WhatsApp e aparece "Cliente com este WhatsApp"; toque nele e o nome e os pets já vêm preenchidos.
3. **Serviço.** Visitas, pacote mensal, visita estendida (3h), hospedagem ou banho em casa. Preencha as datas. O valor é calculado na hora pela tabela. Para mandar duas alternativas, veja [Proposta com duas opções](#proposta-com-duas-opcoes).
4. **Ajustes.** Desconto especial (%), adicionais (cuidado especial, pet reativo, outro) e **Valor final combinado**. Use este último quando fechar um valor diferente da tabela: a proposta mostra a diferença como "Condição especial combinada".
5. **Recado.** Texto livre que aparece no PDF.

O quadro escuro **Conta (só você vê)** mostra o cálculo completo, inclusive o adicional de feriado, que não aparece para o cliente.

A proposta **salva sozinha** enquanto você digita, a partir do momento em que tem o nome do tutor ou de um pet. O número (PL-2026-001…) é dado no primeiro salvamento.

### Rascunho × enviada

Enquanto você preenche, a proposta é um **Rascunho**: já fica salva no painel e aparece na aba Propostas (com borda tracejada), mas **o cliente ainda não recebeu**.

No fim do formulário tem o passo **5 · Enviar para o cliente**, com o que já está pronto (cliente, WhatsApp, pets, serviço e datas) e dois botões:

- **Enviar para Fulana**: abre as opções de envio abaixo;
- **Terminar depois**: guarda o rascunho e volta para Propostas.

Rascunhos esquecidos aparecem em três lugares: aviso no **Hoje** ("X propostas em rascunho"), faixa no topo de **Propostas** e o botão **Terminar e enviar** em cada rascunho da lista (rascunho não tem Aceitou/Recusou: o cliente ainda nem recebeu).

### Enviar

Toque em **Enviar** (no topo, no passo 5 ou na lista). Dá para:

- **Compartilhar PDF**, que abre o WhatsApp ou o app que você escolher;
- **Compartilhar imagem (card)**, uma versão curta para o WhatsApp;
- **Abrir conversa com a mensagem**, com o texto pronto e o Pix copia e cola do sinal;
- **Copiar mensagem**.

Ao enviar, a proposta passa de Rascunho para **Enviada**.

### Menu ••• da proposta

Marcar como aceita ou recusada, voltar para enviada, cancelar o serviço, duplicar (bom para cliente que repete) e excluir.

## Proposta com duas opções

Serve para mandar, no mesmo PDF, duas alternativas para o cliente escolher. Por exemplo: hospedagem aqui em casa **ou** visitas na casa dele.

1. No passo 3 (Serviço), no quadro **Quer oferecer duas opções?**, toque em um atalho:
   - **Hospedagem ou visitas**: opção 1 vira hospedagem e opção 2 vira visitas, com as mesmas datas;
   - **Avulso ou pacote mensal**: opção 1 visitas avulsas, opção 2 pacote mensal;
   - **Outra combinação**: a opção 2 começa igual à 1 e você muda o que quiser.
2. Mude o que for diferente: serviço, datas, desconto, adicionais ou valor combinado. **O desconto (e o valor combinado) é de cada opção**: o passo 4 mostra "Desconto especial da opção N", embaixo aparece o desconto das duas e o botão **Usar o mesmo desconto nas duas**. Use as abas **Opção 1** e **Opção 2** para alternar entre elas. Cliente e recado valem para as duas.
   - **Pets diferentes em cada opção:** com mais de um pet, aparece **Pets nesta opção** logo abaixo das abas. Toque no pet para tirar ou pôr de volta naquela opção. Ex.: opção 1 com os dois gatos (visitas), opção 2 só com um (hospedagem). O preço, o PDF ("Para Mimi") e o aceite usam só os pets daquela opção. Cada opção precisa de pelo menos 1 pet.
3. A opção com ⭐ é a **recomendada**: fica em destaque no PDF e no card. Para trocar, abra a outra opção e toque em **Recomendar a opção**.
4. No PDF, no card e na mensagem aparecem as duas, cada uma com o seu valor. O **Pix do sinal vai junto para cada opção**: no PDF, um QR para cada uma; na mensagem, um Pix copia e cola para cada uma (se o sinal for igual nas duas, vai um só).
5. Quando o cliente responder: menu ••• → **Aceitou a opção 1** ou **Aceitou a opção 2**. O sinal e o saldo saem com o valor da opção escolhida, e ela passa a aparecer como "Escolhida". Se precisar mandar de novo, o PDF já sai com o QR do Pix.

Na lista de propostas, na agenda e nos totais conta a opção recomendada (ou a escolhida, depois da resposta). Para voltar a ter uma opção só, abra a que quer tirar e toque em **remover opção**.

## Clientes com mais de um pet

- Cada pet tem a sua ficha, ligada ao tutor. Um tutor pode ter quantos pets precisar.
- Ao escolher o tutor numa proposta nova, os pets ativos dele entram sozinhos. Tire quem não vai participar.
- Para cadastrar um pet sem fazer proposta: ficha do tutor → **+ Adicionar pet**.
- Para mudar um pet de tutor: ficha do pet → **trocar tutor**.
- Pet que não é mais cliente: desmarque **ativo** na ficha. Ele sai das sugestões, mas o histórico continua.

## Histórico por cliente

Há dois caminhos:

1. **Ficha do tutor → Histórico de orçamentos.** Lista todos os orçamentos dele, do mais novo para o mais antigo: serviço, pets, data em que foi feito, período, valor (com o valor de tabela riscado quando houve desconto) e situação. No topo ficam os totais: orçamentos, aceitos, taxa de aceite e quanto já contratou.
2. **Clientes → Tutores.** Cada tutor mostra o último serviço e quanto já contratou; use **Ordenar → Quem mais contratou** ou **Mais orçamentos**. Toque para abrir a ficha.

## Orçamentos importados

Os orçamentos feitos antes do painel (cards e PDFs de julho a novembro de 2026) foram trazidos para cá com os dados que tínhamos: tutor, pets, raça, idade, porte, serviço e o valor que foi passado ao cliente.

Ao abrir um deles, aparece um aviso **Orçamento importado do histórico**. Nesses orçamentos:

- o valor passado ao cliente está em **Valor final combinado**, então o número não muda mesmo que a tabela tenha mudado;
- onde faltou informação, o campo ficou vazio: datas, WhatsApp, foto, nome de alguns pets e tutores;
- todos entraram como **Enviada**. Marque como aceita ou recusada conforme o que aconteceu (dá para marcar vários de uma vez em Propostas → **Selecionar**);
- os do Hulk e Máximus e do Lupi já estão com **duas opções**.

**Para completar:** use a tela **Completar cadastros** (abaixo). Também dá para abrir o orçamento ou a ficha do pet e preencher por lá.

## Quem fez cada proposta

Cada proposta guarda quem criou (o login). Na lista de **Propostas** aparece "por Larissa", "por Bruno"… (quando a pessoa não tem nome cadastrado em Acessos, aparece um apelido curto tirado do e-mail) e nos **Filtros** tem **Quem fez**. Administrador e Gestora veem as propostas de todo mundo.

> Se uma proposta "sumiu": confira se não há um filtro ligado (a barra de filtros mostra o que está ativo) ou se a aba de status não está em Enviadas/Aceitas. Rascunhos aparecem em **Todas** e **Rascunhos**. Propostas feitas no gerador antigo (link do Claude) **não** entram no painel.

## Enquadrar a foto do pet

Sempre que você escolhe uma foto de pet (na proposta, na ficha, nas Fichas dos pets, em Completar cadastros ou na área do tutor), abre **Enquadrar a foto** (refeito na v2.27). A foto aparece **inteira** com um círculo por cima, e uma prévia redonda mostra como vai ficar.

| Gesto | O que faz |
|---|---|
| Arrastar | Move o círculo até o pet |
| Puxar a bolinha da borda, dois dedos, a barra ou **−** / **+** | **−** afasta (círculo maior), **+** aproxima (círculo menor) |
| **Mostrar a foto toda** | O círculo cobre a foto inteira (o que sobra fica creme) |
| **Centralizar** / **Girar** | Volta o círculo ao meio / gira 90° |

## Aniversários

Na ficha do pet (painel) há o campo **Aniversário**: dia, mês e, se souber, o ano (aí a idade é calculada). O cliente também pode preencher pela área do tutor. Na tela **Hoje**, os aniversários dos próximos 7 dias aparecem numa lista; no dia, tem o botão **Parabéns**, que abre o WhatsApp do cliente com uma mensagem pronta.

## Completar cadastros

Junta numa tela só tudo o que está faltando, principalmente nos orçamentos importados. Abra pelo aviso **Completar cadastros** no Hoje ou em **Clientes › Incompletos** (só Administrador e Gestora).

| Parte | O que fazer ali mesmo |
|---|---|
| Propostas sem cliente | Toque para abrir e escolher o cliente |
| Clientes sem WhatsApp | Digite o número e toque em **Salvar** |
| Pets sem nome / sem raça | Digite e toque em **Salvar** |
| Pets sem foto | Toque em **Pôr foto** e escolha a foto do celular |
| Orçamentos sem data | Toque para abrir e pôr as datas |

Cada item some da lista assim que é salvo. O aviso no Hoje mostra quantas informações ainda faltam.


## Depois que o cliente responde

Dá para fazer tudo direto da lista, sem abrir o orçamento: em **A fazer** e **Aguardando** use os botões embaixo de cada um (Aceitou, Recusou, Cobrar, Adiar); em **Todas**, toque em **Respondeu?**.

- **✅ Aceitou:** pede uma confirmação e lança o sinal e o saldo no Financeiro. Se o orçamento tiver duas opções, pergunta qual foi aceita.
- **✖ Recusou:** muda na hora. Se tocou errado, toque em **Desfazer** no aviso.
- **Vários de uma vez:** em Propostas, toque em **Selecionar**, marque os orçamentos e escolha **Aceitaram**, **Recusaram** ou **Sem resposta**.

Dentro do orçamento também funciona:

- **Aceitou:** menu ••• → **Cliente aceitou**. O sistema lança duas parcelas no Financeiro: o sinal de 50% (vence hoje) e o saldo de 50% (vence no último dia do serviço). O serviço aparece na Agenda e em Hoje.
- **Regra do sinal e do restante (v2.37):** o cliente paga o **sinal quando reserva** (proposta aceita) e o **restante quando você entrega o pet**. O painel dá essas baixas sozinho: o sinal fica pago na reserva, e o restante fica pago no dia seguinte ao fim do serviço, com a data da entrega. No dia da entrega ele ainda aparece em **A receber**, como lembrete. Se um cliente não pagou, abra a parcela e toque em **Desmarcar**: ela volta para A receber e o painel não dá baixa nela de novo.
- **Recebeu o dinheiro:** Financeiro → **A receber** → **Recebi**. Já vem com Pix, o valor da parcela e a data de hoje; é só confirmar. Também dá para fazer isso dentro da proposta, no quadro Pagamentos.
- **Recusou:** menu ••• → **Cliente recusou**. Entra na taxa de aceite.
- **Desistiu depois de aceitar:** menu ••• → **Cancelar serviço**.

## Propostas › A fazer e Aguardando

Desde a v2.21, as antigas seções Em aberto, Cobrar e Reconfirmar viraram duas, e **cada proposta aparece num lugar só**:

| Seção | Grupo | O que entra |
|---|---|---|
| **A fazer** | **Serviço chegando** | Recusou, deixou vencer ou **ainda não respondeu**, e o cuidado começa em até 2 dias (Configurações → "Reconfirmar quantos dias antes do serviço"). Muita gente diz "não" porque vai deixar com um conhecido, e na hora não dá certo. Botões: **Chamar** (abre o WhatsApp com a mensagem pronta e tira da lista), **Fechou** (aceitou de última hora; gera sinal e saldo) e **Resolveu sem a gente** (tira da lista e manda para **Recusadas** quem ainda não tinha respondido; dá para desfazer). Quando a data está perto, a proposta sai de "Cobrar resposta" e fica só aqui |
| **A fazer** | **Cobrar resposta** | Enviadas há 2 dias ou mais sem resposta (1ª cobrança). Da 2ª em diante, a espera é de 3 dias. Os prazos mudam em Configurações → "1ª cobrança após" e "Demais cobranças a cada" |
| **Aguardando** | **Enviadas há pouco** | Ainda dentro do prazo, é só esperar. Depois de cobrar, a proposta vem para cá até o próximo prazo |
| **Aguardando** | **Adiadas** | Você pediu para lembrar numa data. Voltam para A fazer nesse dia |
| **Aguardando** | **Paradas** | Sem resposta há mais de 15 dias (Configurações → "Considerar sem resposta depois de"). Dá para marcar todas de uma vez como sem resposta |

O número na aba **Propostas** (barra de baixo) é o mesmo de **A fazer**. Rascunhos não enviados aparecem num aviso no alto de A fazer e ficam em **Todas › Rascunho**.

**Como cobrar:** toque em **💬 Cobrar** (da 2ª vez em diante o botão vira **Lembrar (2ª vez)**). Abre o WhatsApp do tutor com a mensagem pronta, e a mensagem muda conforme a vez:

1. 1ª vez: pergunta com carinho se deu para ver e se ficou alguma dúvida.
2. 2ª vez: avisa que as datas estão procuradas e oferece segurar com o sinal.
3. 3ª vez em diante: avisa que vai liberar as datas na agenda.

Revise a mensagem no WhatsApp e mande. A cobrança fica registrada (quantas vezes e quando), a proposta vai para **Aguardando** e volta para **A fazer** depois do prazo.

**⏰ Adiar:** quando o cliente pediu um tempo ("vou ver com meu marido", "te falo na sexta"). Escolha amanhã, 3 dias, 1 semana, 15 dias ou uma data.

Se o tutor não tem WhatsApp cadastrado, o WhatsApp abre para você escolher o contato.

## Financeiro

O Financeiro responde três perguntas, uma em cada botão do alto.

| Botão | Pergunta | O que mostra |
|---|---|---|
| **A receber** | Quem me deve? | Um cartão por serviço aceito, com tutor, pets e datas. Sinal e saldo ficam juntos: o que já foi pago aparece com ✓. Separado em **Vencido**, **Vence nesta semana** e **Depois**. Tem busca por tutor ou pet. |
| **Recebido** | Quanto entrou? | Total do mês, quanto veio por Pix, dinheiro e cartão, e a lista por dia. Use ‹ › para trocar de mês. |
| **Resumo** | Como foi o mês? | Quanto você **vendeu** (propostas aceitas que começam no mês, pagas ou não), quanto **entrou** no caixa, a comparação com o mês anterior, a média por serviço e o vendido por tipo de serviço. |

**Recebi:** abre já preenchido com Pix, o valor da parcela e a data de hoje. Se recebeu menos (pagamento parcial), troque o valor: a diferença continua em **A receber** como "Restante". A forma de pagamento usada fica guardada para a próxima vez.

**Cobrar:** abre o WhatsApp com uma mensagem pronta para a próxima parcela, com o Pix copia e cola quando a chave Pix está preenchida em Configurações. Aparece mesmo antes de vencer.

**Desfazer** (em Recebido) pede confirmação antes de devolver o pagamento para "A receber".

## Cópia do banco

Só para administrador. Em **Configurações › Cópia do banco**, toque em **Baixar cópia agora**: o painel baixa um arquivo `petlar-AAAA-MM-DD.json` com tutores, pets, propostas, pagamentos, diário e configurações (as fotos ficam de fora). Guarde na pasta do projeto, no notebook (06 Pessoal › Projetos › PetSister). Quando passar de 7 dias sem cópia, a tela **Hoje** mostra o lembrete **Fazer a cópia do banco**.

## Ordenar

Ao lado de **Filtros** fica o **Ordenar**: toque e escolha a ordem da lista. Cada tela lembra a sua escolha neste aparelho, e dá para trocar a qualquer momento.

| Tela | Ordens |
|---|---|
| Propostas | Adicionadas recentemente, Serviço mais próximo, Maior valor, Menor valor, Tutor de A a Z, Situação (aguardando primeiro), Mais antigas |
| Propostas › A fazer e Aguardando | Serviço mais próximo (padrão), Enviada há mais tempo, Enviada mais recente, Maior valor, Tutor de A a Z |
| Financeiro (A receber) | Vence primeiro, Maior valor, Serviço mais próximo, Tutor de A a Z |
| Pets | Nome de A a Z, Adicionados recentemente, Próximo serviço, Tutor de A a Z |
| Tutores | Nome de A a Z, Adicionados recentemente, Último serviço, Quem mais contratou, Mais orçamentos |

## Filtros

As abas Propostas, Pets, Tutores e Agenda têm o botão **⚙️ Filtros**. O Financeiro tem uma busca por nome.

1. Toque em **Filtros**, marque o que quer ver e toque em **Aplicar**.
2. Cada filtro ativo vira uma etiqueta embaixo do botão. Toque na etiqueta para tirar só aquele filtro, ou em **Limpar tudo**.
3. O filtro fica guardado no aparelho: ao voltar para a aba, ele continua lá. Períodos como "Este mês" se atualizam sozinhos.

| Aba | Dá para filtrar por |
|---|---|
| Propostas | Data em que foi feita · data do serviço · tipo de serviço · cidade · valor (mínimo e máximo). Junta com a situação (Enviadas, Aceitas…) e a busca. Os números do topo seguem o filtro. |
| Pets | Espécie · porte · ativos ou inativos · com ou sem foto · cuidados (remédio, limitação, reativo) · nome do tutor |
| Tutores | Cidade · bairro · situação (já fechou, tem orçamento sem resposta, nunca fechou) · data do último orçamento · com ou sem WhatsApp |
| Agenda | Tipo de serviço · espécie · nome do tutor ou do pet. O aviso de limite vale para cada casa: com **Todos**, acende se qualquer casa passar; escolhendo uma pessoa, só a casa dela conta. |


## Visita do dia (diário do pet)

> **Em espera desde a v2.27 (21/12/2026).** O relatório de visita (diário do dia, fotos e resumo para o tutor) está escondido no painel e na página do tutor, por decisão do Bruno. O que já foi registrado continua guardado. Para voltar, é só pedir: muda uma chave (`DIARIO_ATIVO` em `js/config.js`).

A ideia: **marcar o que acontece é o mesmo que avisar o tutor**. Você não precisa lembrar de "alimentar" nada à parte. No fim da visita, um botão monta a mensagem para o WhatsApp com tudo o que você marcou e o link da página do pet.

**Onde abrir:** a tela **Hoje** mostra no topo um cartão para cada atendimento do dia, com a foto dos pets e um botão grande:

| Botão | Quando aparece |
|---|---|
| **Começar visita** | Visitas, pacote ou banho, nada marcado ainda |
| **Registrar o dia** | Hospedagem, nada marcado ainda |
| **Continuar e avisar** | Já tem coisa marcada, mas o resumo ainda não foi mandado |
| **Abrir o dia** | O resumo já foi mandado (o cartão fica verde: "Resumo enviado às 15:20") |

A partir das 17h, o cartão de quem ainda não recebeu o resumo fica terracota, para lembrar. Também dá para abrir pelo orçamento aceito: menu ••• → **Diário do serviço**.

**Na visita:**

1. Toque em cada coisa assim que acontecer: Comeu · Bebeu água · Passeou (só cachorro) · Xixi · Cocô · Brincou · Dormiu · Remédio. O botão fica **verde com a hora**, então dá para ver o que já foi feito. Na hospedagem, aparecem também **Chegou** (1º dia) e **Foi para casa** (último dia).
2. **Foto ou vídeo:** tire ou escolha da galeria. A foto vai para a página do tutor (não precisa mais mandar pelo WhatsApp). Vídeos de até 90 segundos.
3. **Escrever um recado:** "comeu tudo e dormiu no sofá". Aparece em destaque para o tutor.
4. Com mais de um pet, **Marcar para** escolhe de quem é. Já vêm todos marcados.
5. Errou? **Desfazer** no aviso. Para mudar hora ou texto, ou apagar, toque no registro em **O dia até agora**.
6. As setas mudam o dia. Registro feito em outro dia entra ao meio-dia (dá para ajustar a hora).

**Mandar só o link da página** (logo abaixo de Foto e Recado): manda o link sem resumo, a qualquer hora.

**Terminar e avisar o tutor** (botão fixo embaixo): abre o resumo pronto, com o link da página do pet no fim. Dá para mudar o texto. Toque em **Mandar no WhatsApp**. O link é criado (ou renovado) sozinho, sem precisar ir na ficha do tutor.

A ficha de cada pet continua mostrando o diário de todos os serviços.

## Espaço para fotos e vídeos

> Desde a v2.18 (04/12/2026), as fotos e vídeos da visita ficam no painel e aparecem na página do tutor.

Fotos e vídeos ficam no armazenamento privado do Supabase (plano grátis: **1 GB**). Em **Configurações → Fotos e vídeos guardados** aparece quanto já foi usado.

| Tipo | Tamanho médio | Cabe em 1 GB |
|---|---|---|
| Foto (já diminuída pelo painel) | 0,2 a 0,3 MB | 3.000 a 5.000 fotos |
| Vídeo curto original (até 48 MB) | 10 a 48 MB | 20 a 100 vídeos |
| Vídeo regravado em Full HD (30 s) | cerca de 45 MB | cerca de 22 vídeos |

- Quando passar de 80%, a barra fica terracota e aparece um aviso.
- O botão **Apagar vídeos com mais de 90 dias** libera espaço (as fotos ficam). A área do tutor mostra só os últimos 60 dias.
- Com vídeos em alta qualidade, 1 GB enche rápido. Para guardar os vídeos **originais em 4K** sem limite de tamanho, é preciso mais espaço: Cloudflare R2 (10 GB grátis e depois cerca de R$ 0,08 por GB por mês; precisa cadastrar um cartão) ou o plano Pro do Supabase (US$ 25/mês, 100 GB).

## Área do tutor

Cada cliente tem uma **página só dele**, sem senha e sem código. Desde a v2.18 o link vai **sozinho no fim de cada resumo da visita**, então o tutor recebe todo dia que tiver cuidado. Não precisa mais criar e mandar o link à parte (mas ainda dá, pela ficha do tutor).

### Onde fica o link

| Onde | Como |
|---|---|
| **Fim de cada resumo** | Automático: **Terminar e avisar** já põe o link no fim da mensagem |
| **Tela da visita** | **Mandar só o link da página do Bento**: manda o link sozinho, a qualquer hora (ex.: no 1º dia) |
| **Depois do aceite** | A mensagem de confirmação já vai com o link |
| **Ficha do tutor › Área do tutor** | Copiar, mandar no WhatsApp, ver como o tutor vê, trocar ou desativar |

### O que o cliente vê

Uma página só, sem abas e sem tela de aceite. Ele toca no link e já cai no dia do pet:

| Parte da página | O que tem |
|---|---|
| **Topo** | Foto dos pets e o status: "Hospedado com a Lari, até 06/12", "Com a Lari hoje" ou "Próximo cuidado: sex, 06/12" |
| **Avisos** | Orçamento esperando resposta e sinal (Pix) pendente |
| **Hoje** | As fotos do dia (passando para o lado), o que já foi feito (comeu, água, passeio, xixi, cocô, remédio, com a hora), os recados em destaque e **Ver tudo de hoje** |
| **Fotos** | As 6 mais recentes; **Ver as N** abre todas. Toque para ver em tela cheia e salvar |
| **Dias anteriores** | Um por linha ("Ontem · 3 registros · 2 fotos"); toque para abrir |
| **Próximos cuidados** | Datas confirmadas, com o Pix do sinal se faltar |
| **Ficha dos pets** | O que falta preencher. Toque no pet para completar (porte, o que come, remédios e o resto se quiser) e trocar a foto |
| **Pagamentos** e **Cuidados anteriores** | Pago ou a vencer, com Pix; estrelas para avaliar |
| **Seus dados** | WhatsApp, endereço, bairro, cidade e e-mail (fica recolhido quando está tudo preenchido) |
| **Rodapé** | Instagram, como deixar na tela do celular e o aviso de privacidade |

Um botão verde **Falar com a Lari** fica sempre embaixo. Quando ele confirma um orçamento, a proposta vira **Aceita** e abre o Pix do sinal.

### O que muda no painel

- Quando o cliente aceita pelo link, a proposta fica **Aceita**, com sinal e saldo lançados no Financeiro.
- Quando ele atualiza a ficha ou a foto, a ficha do pet mostra **O tutor atualizou a ficha pela área do tutor**.
- Ele só vê os próprios pets. Valores de outros clientes, a agenda e o financeiro nunca aparecem.
- Na ficha do tutor (Área do tutor) dá para ver o último acesso e quantas vezes ele entrou, copiar, **Trocar link** (se ele encaminhou para alguém) ou **Desativar**.

### Dicas

- O link é renovado sozinho cada vez que você manda um resumo.
- Para o cliente: no iPhone, Compartilhar → **Adicionar à Tela de Início**. No Android, três pontinhos → **Adicionar à tela inicial**.

## Regras de preço

O painel segue a **tabela v2.4** (10/12/2026). Para consultar com exemplos por número de dias, abra o menu **Preços** (no celular, em **Mais**). A nota completa está no Obsidian ("Pet Lar - Servicos e Precos").

| Item | Regra |
|---|---|
| Visita | **R$ 60**. A 2ª visita do mesmo dia sai pela metade (**R$ 30**) |
| Pacote viagem (visitas) | 5–9 dias −5% · 10–24 dias −10% · 25+ dias −15% |
| Pacote mensal | Mês = 4,3 semanas. 1–2x/semana −5% · 3–4x −10% · 5x ou mais −15% |
| Hospedagem | **P R$ 100 · M R$ 120 · G R$ 140 · GG R$ 160 · gato R$ 100**. Conta o dia de entrada e o de saída. 7–20 diárias −10% · 21+ −15% |
| Hospedagem só no fim de semana | **+20%** em todas as diárias quando a estadia tem até 4 dias, só entre sexta e segunda, com sábado ou domingo (ex.: sexta a domingo, sábado a segunda, sexta a segunda). Não soma com feriado. Não aparece para o cliente |
| Visita estendida (3h) | **Mesma tabela da hospedagem** (P R$ 100 · M R$ 120 · G R$ 140 · GG R$ 160 · gato R$ 100), pet a mais 60%. **+20% no sábado e no domingo** |
| Pet adicional | Visita: +60% se passeia (R$ 36), +R$ 15 se não passeia. Hospedagem e estendida: 60% da diária. **Dá para combinar outro valor em cada proposta:** no passo 4, campo **Pet adicional** (vazio = tabela) |
| Banho em casa | P R$ 90 · M R$ 120 · G R$ 160 · GG R$ 200 · gato R$ 100. Quinzenal −10% · semanal −15% · 2º pet −10%. Com mais de um banho, a proposta mostra **quanto sai cada banho** |
| Exótico | Visitas: igual a qualquer pet (o 2º pet em diante +R$ 15). Hospedagem: valor de gato, com aviso para conferir. Banho: não tem |
| Deslocamento | Itajaí e Camboriú R$ 30 por deslocamento. Outra cidade: valor digitado. **Opcional:** desmarque "Cobrar deslocamento" no passo 1 para não cobrar |
| Feriados | +20% (24/12, 25/12, 31/12, 01/01 e Carnaval). Não aparece para o cliente |
| Pagamento | 50% para confirmar, 50% no fim |
| Arredondamento | Múltiplo de R$ 5 |

### Esconder adicional ou desconto do tutor

- **Adicional** (ex.: cão bravo): desmarque **mostrar para o tutor** no adicional. O valor continua no total, mas entra dentro dos itens do PDF, sem linha separada.

### Pet adicional e adicionais com mais de um pet (v2.39)
- **Valor do pet adicional:** com 2 pets ou mais, o passo 4 começa com o campo **Pet adicional**, um por pet a mais, com o valor da tabela escrito ao lado (ex.: "tabela R$ 15" para o 2º gato nas visitas, "tabela R$ 60" para o 2º cão na hospedagem). Digite o valor combinado por visita ou por diária. Vazio volta para a tabela; 0 não cobra o pet a mais. A conta (só você vê) avisa quando o valor foi combinado.
- **Para quem vale cada adicional:** com 2 pets ou mais, cada adicional tem a escolha **Para cada pet** (o padrão: R$ 20 por dia com 2 pets vira R$ 20 × dias × 2), **Só [nome do pet]** (ex.: só o cardíaco) ou **Uma vez só** (não multiplica). Em %: **Sobre todos os pets** ou só sobre um pet.
- No PDF, o adicional diz para quem é ("· Bolinha" ou "por pet × 3 × 2 pets"). Escondido do tutor, o adicional de um pet só entra **na linha desse pet**.
- Propostas antigas não mudam de valor: adicional em R$ criado antes da v2.39 fica como **Uma vez só**.
- **Desconto ou valor combinado:** desmarque **Mostrar o desconto para o tutor** no passo 4. O PDF, a imagem e a mensagem mostram só o valor final, sem "de R$…" e sem a linha do desconto.
- No painel (quadro do valor) você continua vendo tudo, com a marca "escondido do tutor".

## Palavras usadas no painel

| Palavra | O que quer dizer |
|---|---|
| **Proposta** | O documento que você monta e manda (PDF/imagem). Para o cliente, na área do tutor, aparece como **orçamento** |
| **Tutor / cliente** | A pessoa dona do pet. Tutor é o cadastro; cliente é quem recebe a proposta |
| **A fazer / Aguardando** | Seções da aba Propostas: o que pede mensagem hoje (serviço chegando e cobrar resposta) e o que ainda está no prazo |
| **Clientes** | Aba com Tutores, Pets e Incompletos |
| **Configurações** | Pix, contato, prazos e acessos (nos dois menus) |
| **Como usar** | Este manual (nos dois menus) |

## Dicas e dúvidas

**A proposta não salva.** Ela só salva quando tem o nome do tutor ou de um pet. Confira também a internet: o aviso "Erro ao salvar" some na próxima alteração.

**O QR Code do Pix não aparece no PDF.** Cadastre a chave em Configurações → Chave Pix e use o QR de teste de R$ 1 para conferir se cai na conta certa.

**Quero mandar a mesma proposta com outra data.** Menu ••• → Duplicar.

**Apareceu "Mais hóspedes que o limite" na Agenda.** O limite vale para cada casa: a da Larissa (hospedagens sem ninguém escalado) e a de cada ajudante (as escaladas para ela). O aviso diz o dia e de quem é a casa, por exemplo "27/12 (Leticia: 5)". Reveja as datas, passe um pet para outra pessoa ou ajuste o limite em Configurações.

**Alguém novo vai ajudar.** O Administrador libera o e-mail com o nível **Assistente**.

**Alguém esqueceu a senha.** A própria pessoa pode tocar em **Esqueci a senha** no login. O Administrador tem dois caminhos em Configurações → Quem tem acesso, ao lado do nome:

- **senha provisória**: o painel sugere uma senha fácil de ditar (pode trocar), você toca em **Definir senha** e manda para a pessoa (botões de copiar e de WhatsApp). Ela entra com essa senha e o painel obriga a criar a dela antes de continuar. Se a pessoa ainda não tinha conta, a conta é criada na hora, sem e-mail de confirmação.
- **link de senha**: Chega um e-mail com um link que vale por 1 hora. O e-mail gratuito tem limite de alguns envios por hora; se aparecer aviso de "muitos e-mails", espere uns minutos.

## Histórico de versões

| Versão | Data | O que mudou |
|---|---|---|
| 2.7 | 16/11/2026 | Desconto por opção. Aba **Respostas** com "Reconfirmar perto da data". Parcelas do Financeiro acompanham cancelamento e mudança de valor; "A receber" só de propostas aceitas; "Recebi" com a data de hoje certa. Tutor não aceita proposta vencida. Link do tutor vale 90 dias (com botão Renovar). Aviso quando duas pessoas editam a mesma proposta. Erros do painel registrados em Configurações. Botão primário com mais contraste, botões maiores no celular, letras a partir de 12 px. Senha com mínimo de 8. Mensagens de erro padronizadas, "Tutor" em vez de "Cliente" nas listas de pendências, Financeiro e cadastro do pet. Foto padrão do pet nova; "Dentro de casa, com a gente" no lugar de "Um lar de verdade" |
| 2.29 | 26/12/2026 | **Olho para ver a senha** em todos os campos de senha. **Calendário** na Agenda de quem cuida (mês com os pets de cada dia, entra e sai) |
| 2.30 | 26/12/2026 | Revisão de uso pelos três perfis. **Busca dos Pets** sempre à mostra (digitar leva para Todos). Pets: "Com a gente agora". **Hoje** com a etiqueta de quem cuida. Repasses: **Acertar** guarda o Pix do acerto e a conta mostra **Desde o início, você já pagou**. Quem cuida: **Já recebido** com os Pix, saudação com o nome, ficha sem "Não informado". Assistente sem Aceitas, sem criar/duplicar proposta e com **Fichas dos pets** no Mais. Botões de situação de Propostas › Todas quebram linha no celular. Sem o emoji 🐾 azul do iPhone nos atalhos. O app se corrige sozinho se o celular pegou um arquivo antigo bem na hora de uma atualização |
| 2.31 | 26/12/2026 | **Limite de hospedagem por casa**: 4 hóspedes na casa da Larissa e 4 na de cada ajudante (antes era um limite só, de 3, para todos juntos). O aviso da Agenda diz o dia e de quem é a casa. Nomes da equipe aparecem para a gestora e a assistente (função `equipe_nomes` aplicada) |
| 2.32 | 27/12/2026 | Repasses: bloco **Quando pagar** (o que entra na conta em cada data, já abatendo o adiantado). Botão "Dar baixa" do cuidado virou **Paguei à parte**, com aviso quando já tem Pix lançado (evita contar duas vezes); nos lançamentos, **Já devolvi** / **Já descontei**. Explicação nova no pé da conta |
| 2.33 | 27/12/2026 | Repasses: visão **Por mês** (pets que ela cuidou, cuidados, quanto ganhou e quanto recebeu, mês a mês). Reembolsos e adiantamentos em aberto só têm **Apagar** (saíram "Já descontei" e "Já devolvi"; o Acertar fecha). **Paguei à parte** guarda o Pix no histórico, e Desfazer tira os dois. "Desde o início" não conta mais a sobra do acerto como Pix novo. Trocar de tela rápido não mostra mais "Não consegui abrir esta tela" |
| 2.34 | 27/12/2026 | Repasses: cada cuidado mostra se já está **pago com os Pix**, quanto **falta** ou se está **a pagar**; o **Paguei à parte** só aparece em quem não tem nada coberto. O Pacote 1 aparece como **Pago à parte** (não como reembolso), com Apagar no lugar de Desfazer, e no Por mês fica em "Pago à parte" e soma no que ela ganhou |
| 2.35 | 27/12/2026 | Repasses: cada cuidado com barra e **100% pago / N% pago · faltam R$ X**, automático pelos Pix lançados (quem cuida vê **100% recebido**). Pix lançados num bloco que abre. Pacote 1 com os 6 Pix (R$ 348), agrupados em **Pago à parte · Pacote 1** |
| 2.36 | 27/12/2026 | Correções de estabilidade: cada tela abre numa área nova, então toques e respostas atrasadas da tela anterior não disparam mais na seguinte (ex.: o "Pôr foto" das Fichas dava erro da tela Incompletos). O editor abre certo mesmo tocando em Editar logo depois de abrir a proposta, e a lista **Pessoa** nunca repete ninguém |
| 2.37 | 28/12/2026 | Proposta com **duas opções** leva o **Pix do sinal de cada opção** (um QR para cada no PDF, um copia e cola para cada na mensagem). **A receber de quem cuida** com **Agora / Por mês** (quanto recebeu em cada mês). Lista **Pessoa**: duas pessoas com o mesmo nome aparecem as duas, com o começo do e-mail. Regra **sinal na reserva, restante na entrega** com baixa automática (a parte do banco aguarda autorização) |
| 2.38 | 28/12/2026 | Novo orçamento: as sugestões de cliente mostram os **pets** (para conferir se é a mesma pessoa), e dá para **buscar pelo WhatsApp**: digite o número no campo WhatsApp e toque no cliente. Regra do sinal e do restante **ativada no banco**: 15 parcelas antigas receberam baixa sozinhas e não há mais vencidos |
| 2.39 | 28/12/2026 | Proposta: campo **Pet adicional** no passo 4 para combinar o valor de cada pet a mais (ex.: o 2º gato não precisa ficar em R$ 15). Cada adicional escolhe **para cada pet**, **só um pet** ou **uma vez só**, e o PDF diz para quem é. Sem foto, a ilustração segue a espécie (cão, gato ou exótico) em todo o painel. Valor combinado fecha a soma das linhas do PDF. Proposta reaberta mantém os pets de cada opção |
| 2.28 | 24/12/2026 | Repasses: a conta de cada pessoa mostra **Total combinado**, **Já pago** (quanto cobre os cuidados feitos e quanto é adiantado) e **Falta pagar**. O mesmo no A receber de quem cuida |
| 2.27 | 21/12/2026 | **Busca melhor** (sem acento, com erro de digitação, pelo nome do pet e por telefone). **Telefone padronizado**. **Enquadrar a foto** novo (foto inteira e círculo móvel). Fichas: já ficaram / ainda não vieram e tutor em destaque. **Relatório de visita em espera** |
| 2.26 | 21/12/2026 | **Editar nome e e-mail** de quem tem acesso. Tela **Fichas dos pets**: um pet por vez, arrasta para preencher só o que falta (com foto e botões rápidos) ou para deixar para depois |
| 2.25 | 21/12/2026 | Propostas › **Aceitas** (Acontecendo agora · Próximas · Terminadas · Todas, filtro por quem cuida). Etiqueta de quem cuida nas listas. Agenda separada por pessoa. Repasses viram uma **conta** por pessoa com reembolsos (Uber etc.), adiantamentos e **Acertar** |
| 2.24 | 21/12/2026 | Novo nível **Quem cuida** (login da equipe: agenda com entradas e saídas, ficha dos pets sem telefone do tutor, A receber). No orçamento, escolha quem cuida e quanto recebe (valor ou %). Financeiro › **Repasses**. Aba **Tabela de preços**. Corrigido: telefone do tutor não aparecia ao editar uma proposta |
| 2.23.1 | 14/12/2026 | Corrigido: proposta com duas opções de banho não abria |
| 2.23 | 14/12/2026 | Banho com plano quinzenal ou semanal (ou mais de um pet) mostra **quanto sai cada banho** no PDF, na imagem e na mensagem do WhatsApp |
| 2.22 | 14/12/2026 | Proposta de banho: "Banho e tosa" (sem falar em secagem silenciosa) e "Ambiente que não estressa seu pet" |
| 2.21 | 13/12/2026 | **Sem repetições:** Propostas virou **A fazer · Aguardando · Todas** (antes a mesma proposta aparecia em Em aberto, Cobrar e Reconfirmar). Proposta sem resposta com o serviço chegando fica só em "Serviço chegando". Hoje sem os números que repetiam as listas (serviços hoje e próximos 7 dias) e sem o aviso de rascunhos; próximos 7 dias como prévia, com atalho para a Agenda |
| 2.20 | 13/12/2026 | **Resolveu sem a gente** agora manda para Recusadas quem ainda não tinha respondido (antes só saía da lista e continuava em aberto), com Desfazer |
| 2.19 | 10/12/2026 | **Tabela v2.4:** visita R$ 60 (2ª do dia R$ 30); hospedagem P 100 · M 120 · G 140 · GG 160 e +20% quando é só fim de semana; visita estendida pela tabela da hospedagem com +20% no sábado e domingo. **Deslocamento opcional** e opção de **esconder do tutor** o adicional e o desconto |
| 2.18.1 | 04/12/2026 | Visita do dia: botão **Mandar só o link da página**. Botões maiores para tocar no celular |
| 2.18 | 04/12/2026 | **Visita guiada e página do tutor nova.** Hoje abre com um cartão por atendimento e o botão **Começar visita**; os botões ficam verdes com a hora; **Terminar e avisar** manda o resumo com o link da página do pet. Fotos e vídeos voltam para o painel. A área do tutor virou **uma página só**, sem abas e sem tela de aceite: hoje com fotos, dias anteriores, ficha e pagamentos |
| 2.17 | 03/12/2026 | **Gato não ganha passeio** no texto da proposta (hospedagem e pacote). Nova espécie **Exótico** (pássaro, peixe, hamster…) na proposta, na ficha do pet e nos filtros. Diário e área do tutor sem "passeio" para gato e exótico, e sem xixi/cocô para exótico |
| 2.16 | 01/12/2026 | **Menos abas**: Hoje, Propostas, Agenda, Clientes e Financeiro. Respostas virou as seções **Cobrar** e **Reconfirmar** dentro de Propostas; Tutores, Pets e Completar cadastros viraram **Clientes** (Tutores · Pets · Incompletos). "Por cliente" saiu de Propostas (o histórico fica na ficha do tutor) |
| 2.15 | 30/11/2026 | **Cópia do banco** pelo próprio painel (Configurações › Cópia do banco, só administrador): baixa um arquivo com todos os dados; a tela Hoje lembra quando passar de 7 dias |
| 2.14 | 30/11/2026 | **Ordenar** em todas as listas. Propostas abre em "Em aberto" com a quantidade em cada botão. Respostas pela data do serviço. Pets com Cães/Gatos e próximo serviço. Tutores com último serviço e total contratado. Completar cadastros por tipo e com "não sei". Proposta: passo 4 recolhível, total na barra do celular, nome do pet pode ficar para depois. Depois do aceite, mensagem de confirmação com o link da área do tutor. Configurações com atalhos |
| 2.13 | 30/11/2026 | **Agenda** mais clara no celular: cor por serviço, ícone + número em cada dia e visão **Lista**. Pet da proposta é gravado mesmo sem nome. Configurações mostram os números padrão |
| 2.12.1 | 30/11/2026 | Corrigido: pet sem nome na proposta não ficava ligado à proposta |
| 2.12 | 27/11/2026 | **Financeiro** novo (A receber, Recebido, Resumo; sinal e saldo juntos; Recebi com valor parcial; Cobrar com Pix). Financeiro na barra de baixo e Pets em Mais. Proposta aceita abre como resumo do serviço. Ficha do pet abre como perfil. Tutor com ações no alto e aviso de cadastro repetido. Hoje com atalho de cobranças. Não cria mais tutor repetido ao salvar proposta |
| 2.11.1 | 27/11/2026 | Não duplica tutor com o mesmo WhatsApp; pet sem nome não trava a proposta; corrigido erro ao sair de Propostas |
| 2.11 | 27/11/2026 | Rótulos em letras normais (sem tudo em maiúsculas), sem animações para quem pediu "reduzir movimento" no celular, painel abre mais rápido em internet fraca (arquivos guardados no aparelho até a próxima versão), logo mais leve, filtro por data de criação certo também à noite |
| 2.10 | 19/11/2026 | Visual mais uniforme: letras em 8 tamanhos, cantos e botões padronizados (pequeno, normal e principal), cores num arquivo só. No celular, o nome da tela some da barra de cima enquanto o título grande está à vista (sem repetir). Janelas que abrem por cima prendem o teclado dentro delas e devolvem o foco ao fechar |
| 2.9 | 18/11/2026 | Aba **Respostas** com quatro botões no alto (Cobrar, Reconfirmar, Aguardando, Paradas) em vez de uma lista longa; em Reconfirmar, filtro de prazo (Hoje, até 3 dias, até 7 dias) |
| 2.8 | 17/11/2026 | Segurança do site reforçada (cabeçalhos CSP e HSTS). Quando o tutor confirma uma proposta, tudo é gravado de uma vez só (sem risco de ficar pela metade). Preparada a cópia do banco para o notebook (falta ligar) |
| 2.6 | 12/11/2026 | Quadro "Quer oferecer duas opções?" com atalhos (hospedagem ou visitas; avulso ou pacote). Idade com a palavra "anos" no PDF, no card e na área do tutor |
| 2.5 | 12/11/2026 | Enquadrar a foto do pet (arrastar, zoom com pinça, girar) no painel e na área do tutor |
| 2.4 | 12/11/2026 | Passo 5 da proposta (rascunho explicado, o que falta, Enviar / Terminar depois), rascunhos destacados na lista, aviso no Hoje e botão Enviar nos rascunhos. Fotos e vídeos do diário pelo WhatsApp por enquanto |
| 2.3 | 12/11/2026 | Ficha do pet na área do tutor sem obrigação (só 3 importantes, respostas de um toque, extras recolhidos) e aniversário do pet. Aniversários no Hoje. Quem fez cada proposta (lista e filtro). Vídeo original em qualidade máxima até 48 MB; acima, Full HD |
| 2.2 | 11/11/2026 | Vídeo no diário (diminuído no celular antes de enviar) e medidor de espaço. Área do tutor: Pix no fim da página, cliente completa os próprios dados e os do pet. Pix do sinal da proposta numa faixa própria, com QR maior e a chave |
| 2.1 | 11/11/2026 | Área do tutor refeita como aplicativo com abas (Início, Diário, Fotos, Pets, Mais). Senha provisória pelo Administrador. Pets diferentes em cada opção da proposta. Tela Completar cadastros |
| 2.0 | 10/11/2026 | Área do tutor (link pessoal no WhatsApp: diário, fotos, orçamento com Pix, ficha, avaliação). Painel com a identidade visual da Pet Lar (ícones de traço, paleta oficial, logo em imagem). O nome do cliente só é cadastrado quando você sai do campo |
| 1.5 | 10/11/2026 | Diário do pet: registros com um toque, fotos, recados, linha do tempo e resumo do dia para o WhatsApp |
| 1.4 | 10/11/2026 | Filtros em Propostas, Pets, Tutores, Agenda e Financeiro |
| 1.3 | 10/11/2026 | Aba Cobrar resposta, botões Aceitou/Recusou/Cobrar/Adiar direto da lista, mudança em lote e link de nova senha |
| 1.2 | 10/11/2026 | Proposta com duas opções (recomendada, escolhida e aceite por opção) |
| 1.1 | 10/11/2026 | Níveis de acesso (administrador, gestora, assistente), valor final combinado, histórico por cliente, orçamentos antigos importados, endereço novo e este manual dentro do painel |
| 1.0 | 10/11/2026 | Painel com Hoje, Propostas, Pets, Tutores, Agenda, Financeiro e Configurações, ligado ao banco de dados |
