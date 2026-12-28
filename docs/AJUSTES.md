# Pet Lar · Backlog de ajustes

Lista viva do que melhorar no painel depois do MVP. Cada item tem a situação ao lado do título.
Checklist geral priorizado: `docs/CHECKLIST_MELHORIAS.md`.
Cópia no Obsidian: "Pet Lar - Backlog de Ajustes" (a versão mais recente é a de número mais alto). **Ao pedir, mudar ou entregar um ajuste, atualizar os dois.**

Status: 🟡 a fazer · 🔵 em andamento · ✅ feito · ⏸️ pausado
Origem: **Bruno** (pedido) ou **Claude** (observado durante o desenvolvimento, precisa do seu ok)

## Pedidos do Bruno

### A-01 · Mudar a situação da proposta direto da lista ✅ (v1.3)
- **Origem:** Bruno, 10/11/2026
- **Problema:** em Propostas, para marcar aceita, recusada etc. é preciso abrir a proposta e ir no menu •••. Com muitos orçamentos, fica lento.
- **Ideia de solução:**
  - Botões rápidos em cada linha da lista: **Aceitou**, **Recusou**, **Cobrar** (WhatsApp). Ou um seletor de situação na própria linha.
  - No celular, deslizar a linha para o lado mostra as ações.
  - Seleção de vários de uma vez para mudar a situação em lote (útil para os importados).
  - Mudança otimista, com "Desfazer" no aviso.
- **Atenção:** "Aceitou" lança sinal e saldo no Financeiro. A ação rápida precisa avisar isso.

### A-02 · Filtros em todas as abas ✅ (v1.4)
- **Origem:** Bruno, 10/11/2026
- **Problema:** nenhuma aba filtra por data, tipo de serviço etc.
- **Ideia de solução:** uma barra de filtros padrão, reaproveitada em todas as abas, que lembra a última escolha.

| Aba | Filtros |
|---|---|
| Propostas | Período em que foi feita · período do serviço · tipo de serviço · situação · cidade · faixa de valor · cliente |
| Pets | Espécie · porte · tutor · ativo/inativo · com ou sem foto · com medicação/limitação |
| Tutores | Cidade/bairro · com proposta aceita · sem resposta · último contato |
| Agenda | Tipo de serviço · só hospedagens · só visitas |
| Financeiro | Período · forma de pagamento · pago/em aberto/vencido · tipo de serviço |

- Atalhos de período: hoje, esta semana, este mês, mês passado, personalizado.
- Filtro aplicado aparece como etiqueta removível ("Hospedagem ✕").

### A-03 · Aba "Cobrar resposta" ✅ (v1.3)
- **Origem:** Bruno, 10/11/2026
- **Problema:** falta um lugar só com quem recebeu orçamento e ainda não respondeu. Hoje isso aparece só como "Propostas sem resposta" no fim da tela Hoje.
- **Ideia de solução:**
  - Aba própria (ou atalho fixo no menu) com as propostas Enviadas, da mais antiga para a mais nova.
  - Cada linha mostra: cliente, pets, serviço, valor, **há quantos dias foi enviada** e **quantas vezes já foi cobrada**.
  - Botões: **Cobrar no WhatsApp** (mensagem pronta, tom muda na 1ª, 2ª e 3ª cobrança) · **Aceitou** · **Recusou** · **Adiar** (lembrar daqui a X dias).
  - Registrar cada cobrança: data, quantas vezes e próximo lembrete. No banco, colunas `cobrada_em`, `cobrancas` e `lembrar_em` em `propostas`, ou uma tabela de contatos.
  - Contador no menu ("Cobrar 4") e na tela Hoje.
  - Regra para expirar sozinho: depois de N dias sem resposta, vira "Expirada" (N em Configurações).
- **Depende de:** A-01 (mesmas ações rápidas).

### A-04 · Administrador trocar a senha de outra pessoa ✅ (v2.1)
- **Origem:** Bruno, 10/11/2026
- **Problema:** em Configurações, o administrador não consegue mudar a senha de quem tem acesso. Se a Larissa esquecer, ela precisa usar "Esqueci a senha" sozinha.
- **Ideia de solução:**
  1. **Rápido:** botão "Mandar link de nova senha" ao lado de cada pessoa em Quem tem acesso. Usa o mesmo e-mail do "Esqueci a senha".
  - ✅ Feito na v1.3: botão "🔑 link de senha" em Configurações → Quem tem acesso.
  2. ✅ **Feito na v2.1:** "senha provisória" (Edge Function `admin-senha`; só administrador; a pessoa troca no primeiro acesso). Texto original: "Definir senha provisória". O administrador digita uma senha e a pessoa troca no primeiro acesso. Precisa de uma função no servidor (Edge Function do Supabase com chave de serviço), porque o navegador não pode mudar a senha de outra pessoa.

## Observados durante o desenvolvimento (precisam do seu ok)

### C-01 · Proposta com duas opções ✅ (v1.2, 10/11/2026)
- **Origem:** Claude, aprovado pelo Bruno. Três dos orçamentos antigos (Karina, Hulk e Máximus, Lupi) tinham 2 opções no mesmo card.
- **Entregue:** "+ Adicionar opção 2" no passo 3 do editor. Cada opção tem serviço, datas, desconto, adicionais e valor combinado próprios; cliente, pets e recado são comuns. Uma fica ⭐ recomendada (destaque no PDF e no card; é a que conta na lista, agenda e totais). PDF, card e mensagem mostram as duas; o Pix do sinal só aparece depois da escolha. Menu ••• → "Aceitou a opção 1/2" lança sinal e saldo da opção escolhida.
- Hulk e Máximus (PL-2026-011) e Lupi (PL-2026-013) foram convertidos para 2 opções. Karina (PL-2026-009) ficou com a opção 2 no recado, porque a opção 2 era só para 1 dos 2 gatos.
- **Limite conhecido:** as duas opções usam os mesmos pets. Ver C-05.

### C-02 · Completar os orçamentos importados ✅ (v2.1, falta só material)
- **Origem:** Claude. 12 entraram como Enviada. Faltam fotos, datas, WhatsApp, alguns nomes de pets e 4 tutores.
- **Ideia:** depois do A-01, marcar a situação em lote. As fotos podem ser enviadas para o Claude colocar.
- **Entregue (v2.1):** tela Completar cadastros (`#/completar`) com edição ali mesmo e aviso no Hoje. Situação em 11/11: 10 clientes sem WhatsApp, 19 pets sem foto, 6 sem raça, 6 sem nome, 8 orçamentos sem data, 4 sem cliente. As fotos dependem do material (mandar para o Claude ou a Lari pôr pela tela).

### C-03 · Proteção de senha vazada no login ⏸️ (decidido: não ligar agora)
- **Origem:** Claude, aviso do Supabase.
- **Onde fica:** Supabase → projeto pet-lar → Authentication → Sign In / Providers → Email → "Prevent use of leaked passwords".
- **Bloqueio:** só existe no plano Pro do Supabase (US$ 25/mês). No plano grátis não dá para ligar.
- **Alternativa grátis (mesma tela):** "Minimum password length" = 8 e "Password requirements" = letras e números.
- **Decisão (Bruno, 10/11/2026):** não precisa agora.

### C-04 · Assistente e valores pela API ⏸️ (sem uso hoje)
- **Origem:** Claude. A assistente não vê valores nas telas, mas, tecnicamente, consegue ler o valor das propostas aceitas pela API. Isso só importa se um dia entrar alguém de fora da família.
- **Ideia:** uma view sem colunas de valor para a assistente.
- **Decisão (Bruno, 10/11/2026):** hoje só Bruno e Larissa usam o painel, então não há login de assistente. O nível continua pronto no sistema para quando precisar.

### C-05 · Pets diferentes em cada opção ✅ (v2.1)
- **Origem:** Claude. Caso da Karina: opção 1 com os 2 gatos (visitas), opção 2 só com 1 gato (hospedagem).
- **Ideia:** na opção 2, marcar quais pets participam.
- **Entregue (v2.1):** "Pets nesta opção" no editor; preço, PDF, resumo e aceite (painel e área do tutor) usam só os pets da opção.

## Novas funcionalidades (futuro)

### F-01 · Área do tutor ✅ (v2.0)
- **Origem:** Bruno, 10/11/2026
- **O que é:** telas para o tutor entrar pelo celular e acompanhar o pet: se já comeu, se dormiu, passeios, fotos e vídeos das atividades, recados da Lari.
- **Acesso (decidido pelo Bruno, 10/11/2026): link pessoal.** Muitos clientes têm pouca familiaridade com tecnologia, então nada de senha nem código por SMS.
  - Na ficha do tutor, a Lari toca em "Mandar acesso" e sai uma mensagem de WhatsApp com o link dele.
  - O link abre direto a área do tutor e pode ser salvo na tela de início do celular.
  - Cada link vale só para aquele tutor, pode ser cancelado e trocado a qualquer momento, e pode ter validade (ex.: até o fim da estadia).
  - Plano B, se um dia precisar: tela que pede só o telefone. Sem código de confirmação, porém, qualquer pessoa que souber o número entraria, então o link continua mais seguro e mais simples.
- **Entregue (v2.0, 10/11/2026):**
  - Página `/t/#<código>`; o código fica depois do `#` (não vai para logs) e é guardado no aparelho.
  - Edge Function `portal` (sem login, valida o código e só devolve dados daquele tutor).
  - Tabelas `tutor_acessos` (links) e `avaliacoes`; coluna `pets.atualizado_tutor_em`. Só a gestão vê e cria links.
  - Aviso de privacidade (LGPD) na primeira entrada.
  - Orçamentos com aceite por opção e Pix do sinal; diário de hoje e dos últimos 60 dias; galeria; ficha e foto do pet; avaliação de 1 a 5.
  - No painel: caixa Área do tutor na ficha do cliente (criar, mandar no WhatsApp, copiar, ver como o tutor vê, trocar, desativar).
  - Testes: `tests/test_portal.py` (62 verificações, iPhone e computador).
- **v2.1 (11/11/2026):** refeita como aplicativo com barra de abas (Início, Diário, Fotos, Pets, Mais) e visual próprio (pet em destaque na "casa" sálvia com arco terracota, o dia do pet com marcações, visor de fotos em tela cheia, ficha editada item por item). Pedido do Bruno: o formato de página única e o visual não estavam bons.
- **Fica para depois:** aviso no celular quando entra foto nova (notificação), validade automática do link, vídeos.
- **O que mais pode entrar:**
  - O tutor completa a ficha do pet: alimentação, remédios, veterinário, acesso à casa. Isso substitui a anamnese longa.
  - Ver e aceitar o orçamento, com o Pix do sinal.
  - Histórico de serviços e fotos de estadias anteriores.
  - Avaliação no fim do serviço.
  - Aviso no celular quando entra foto nova (app instalado na tela de início).
- **Cuidados:**
  - Cada tutor vê só os próprios pets (regra no banco).
  - As fotos ficam privadas, com links temporários.
  - Pedir o consentimento do tutor (LGPD), porque são fotos da casa dele.
  - Espaço para fotos: o plano grátis do Supabase tem 1 GB, o que dá cerca de 5 mil fotos comprimidas.

### F-02 · Diário do pet (lado da Lari) ✅ (v1.5)
- **Origem:** Claude, como base do F-01.
- **O que é:** durante uma estadia ou visita, a Lari registra com botões rápidos: comeu, bebeu água, passeou, fez xixi/cocô, tomou remédio, dormiu, brincou. Cada registro aceita foto e observação, e tudo fica com o horário.
- **Já útil sem o F-01:** gera o relatório do dia pronto para mandar no WhatsApp, e fica salvo no histórico do pet.
- **Entregue (v1.5):**
  - Tela Diário (`#/diario/<serviço>`): 10 botões, com escolha de pets quando há mais de um.
  - Foto com legenda, guardada em `pets/diario/…`, privada.
  - Recado, Desfazer, e editar a hora ou apagar um registro.
  - Navegação pelos dias do serviço.
  - Resumo do dia para o WhatsApp e compartilhamento das fotos.
  - Diário na ficha do pet.
  - Acesso pela tela Hoje, pelo menu da proposta aceita e pela tela Serviço (assistente).
  - Tabela `diario` com regras de acesso no banco.

### F-03 · Vídeos no diário e espaço de armazenamento ✅ (v2.2)
- **Origem:** Bruno, 11/11/2026 ("a Lari tem que ter como adicionar foto e vídeo… talvez Google Drive? veja se o armazenamento não vai ser um problema").
- **Decisão:** fotos e vídeos ficam no Supabase (privado, com link temporário), porque já tem controle de acesso por tutor. Os vídeos são diminuídos no próprio celular (480p, ~1,2 Mbps; 30 s ≈ 5 MB), até 90 s e 45 MB.
- **Por que não Google Drive agora:** precisaria criar um projeto no Google Cloud (chave OAuth), a Lari entrar com a conta Google no painel, e cada vídeo teria que ficar "qualquer pessoa com o link" para o tutor ver, sem o controle do link pessoal. Fica como plano B.
- **Medidor:** Configurações → Fotos e vídeos guardados (alerta acima de 80% de 1 GB) e botão para apagar vídeos com mais de 90 dias.
- **Se encher:** Supabase Pro (US$ 25/mês, 100 GB) ou Cloudflare R2 para vídeos (10 GB grátis; exige cartão cadastrado).
- **Mudança 12/11 (pedido do Bruno: "não pode ficar em resolução ruim, temos um iPhone 17 Pro Max"):** o vídeo vai original até 48 MB; acima disso é regravado em Full HD com a maior taxa que cabe (4 a 16 Mbps). 480p foi abandonado.
- **Pendente (decisão do Bruno):** guardar o original em 4K exige R2 ou Supabase Pro (ver F-04).

### F-04 · Vídeos originais em 4K ⏸️ pausado (12/11: por enquanto fotos e vídeos vão pelo WhatsApp; rever quando tiver mais cadência)
- iPhone 17 Pro Max: 4K 30 qps ≈ 190 MB por minuto; 4K 60 qps ≈ 440 MB/min. O plano grátis do Supabase aceita 50 MB por arquivo e 1 GB no total.
- **Opção A (recomendada): Cloudflare R2** só para vídeos. 10 GB grátis, sem custo de download, ~US$ 0,015/GB/mês depois (100 GB ≈ US$ 1,35/mês). Precisa ativar o R2 com cartão no Cloudflare; depois o Claude liga ao Worker (envio em partes, link temporário para o tutor).
- **Opção B: Supabase Pro** (US$ 25/mês): 100 GB e arquivos grandes; nada muda no código além do limite.

### F-05 · Ficha do pet na área do tutor (refeita) ✅ (v2.3)
- Nada obrigatório: só porte, o que come e remédios aparecem como "importante". O resto fica recolhido em "Se quiser contar mais". Respostas de um toque. Aniversário (dia/mês e ano opcional; coluna `pets.aniversario`, formato `AAAA-MM-DD` ou `---MM-DD`).

### F-06 · Quem fez cada proposta ✅ (v2.3)
- Coluna `propostas.criado_por` (e-mail do login). Lista mostra "por Fulano" e o filtro "Quem fez". Origem: proposta do salsicha feita pela Larissa que não apareceu para o Bruno (não estava no banco; ver resposta de 12/11).

### A-05 · Rascunho × enviada mais claro ✅ (v2.4)
- **Origem:** Bruno, 12/11: a Larissa não apertou em Enviar e achou que a proposta tinha sumido ("o enviar não é muito didático").
- **Feito:** passo 5 no fim do formulário (aviso de rascunho, lista do que falta, "Enviar para Fulana" e "Terminar depois"); rascunho com borda tracejada e botão Enviar na lista; faixa "X rascunhos ainda não enviados"; aviso no Hoje; rota `#/proposta/:id/enviar`.

### F-03 · Mídia no diário ⏸️ (12/11)
- Fotos e vídeos do diário pelo WhatsApp por enquanto. O botão do diário abre a conversa e registra "Fotos e vídeos enviados no seu WhatsApp". A aba Fotos da área do tutor some quando não há mídia. Para voltar: `MIDIA_NO_PAINEL = true` em `public/js/config.js`.

### F-07 · Enquadrar a foto do pet ✅ (v2.5)
- **Origem:** Bruno, 12/11 ("reposicionar, dar zoom, enquadrar a foto do cachorro").
- **Feito:** `public/js/recorte.js` (arrastar, pinça, barra de zoom, girar, teclado); recorte quadrado até 1080 px em JPEG. Usado na proposta, ficha do pet, Completar cadastros e área do tutor; botão **Enquadrar** para fotos já salvas.

### A-06 · Idade sem unidade e duas opções escondidas ✅ (v2.6)
- **Origem:** Bruno, 12/11: no card aparecia só o número da idade; e ele não sabia que dava para mandar duas opções.
- **Feito:** idade escrita só com número vira "4 anos" (PDF, card do WhatsApp, área do tutor; na lista de pets do PDF sai "Idade: 4 anos"). O botão pequeno "+ Adicionar opção 2" virou o quadro **Quer oferecer duas opções?** com atalhos que já montam as duas opções.
- Testes: relógio dos testes fixado em UTC (falhavam à noite no horário de Brasília).

### A-07 · Tirar a "Espécie" da proposta ✅ (v2.7)
- **Origem:** Bruno, 13/11/2026: o quadro "Quem vamos cuidar" do PDF mostra "Espécie: Cão". Não vale a pena aparecer na proposta.
- **Ideia:** remover a linha Espécie da ficha do PDF (1 pet) e o "Cão/Gato" dos cartões de vários pets. Para gato, manter só o que já diferencia (ex.: sem porte). A espécie continua no cadastro, porque muda o preço e o diário.
- **Onde:** `public/js/pages/proposta.js`, função que monta `ficha` e `petsHTML` (renderPage).

### A-08 · Desconto por opção ✅ (v2.7)
- **Origem:** Bruno, 13/11/2026: com duas opções, o desconto só vai para a proposta 2; quer dar desconto em uma opção específica.
- **Leitura do código (provável, não reproduzido):** o desconto já é guardado por opção (`descManual` em `SVC_KEYS`, `proposta.js:351`), mas o campo fica no quadro "4 Ajustes e recado", longe das abas, e grava na opção que estiver aberta (`S.editando`), que após os atalhos é a 2.
- **Ideia:** mostrar "Desconto da opção 1/2" dentro de cada opção (ou os dois juntos) e o resumo com o desconto de cada uma.

### A-09 · Foto padrão do pet sem foto ✅ (v2.7)
- **Origem:** Bruno, 13/11/2026: o cachorrinho que aparece quando o pet não tem foto está feio.
- **Ideia:** ilustração da marca, com cor por espécie. Aparece em 21 de 27 pets hoje. Verificar se sai no PDF.

### A-10 · Trocar "Um lar de verdade" ✅ (v2.7)
- **Origem:** Bruno, 13/11/2026: o termo, usado para falar da casa da Larissa, é ruim.
- **Onde:** `public/js/pages/proposta.js:421` (selo "Um lar de verdade") e `:641` ("aqui em casa").
- **Falta:** o Bruno dizer a ideia ou escolher entre as sugestões do checklist.

### A-11 · Cobrar em 2–3 dias e reconfirmar perto da data ✅ (v2.7)
- **Origem:** Bruno, 13/11/2026.
- **Parte 1:** cobrar 2–3 dias depois de enviar. Já existe: Configurações → "Lembrar proposta sem resposta após (dias)" (hoje 2). Falta confirmar o que mais ele quer.
- **Parte 2 (nova):** lista de propostas **recusadas e em aberto** com serviço em até 2 dias (ajustável). Motivo: muita gente recusa porque vai deixar com um conhecido e, na hora, desiste. Linha com tutor, pet, serviço, data, motivo da recusa (campo novo opcional `propostas.motivo_recusa`) e WhatsApp com mensagem pronta ("Deu certo de alguém ficar com o Thor?"); botões "Fechou" e "Deixa para lá".

## Histórico
| Data | O quê |
|---|---|
| 16/11/2026 | v2.7: lote do checklist (L-01 a L-32 menos os que dependem de decisão ou dados). A-07 a A-11 entregues. Defaults usados onde as 9 perguntas ficaram sem resposta: parcelas recalculam sozinhas; proposta vencida bloqueia o aceite; link do tutor vale 90 dias (renovável); menu "Cobrar" virou "Respostas"; "Dentro de casa, com a gente" no lugar de "Um lar de verdade"; desconto por opção com botão "usar o mesmo nas duas" |
| 13/11/2026 | Raio-X e auditoria de front-end juntados em `docs/CHECKLIST_MELHORIAS.md`; entraram A-08 a A-11 (desconto por opção, foto padrão, "lar de verdade", cobrar perto da data) |
| 13/11/2026 | Anotado A-07 (tirar "Espécie" da proposta) |
| 12/11/2026 | v2.6: idade com unidade, convite para duas opções (A-06) |
| 12/11/2026 | v2.5: enquadrar a foto do pet (F-07) |
| 12/11/2026 | v2.4: passo 5 / rascunhos (A-05); mídia do diário pelo WhatsApp (F-03 pausado) |
| 12/11/2026 | v2.3: ficha do tutor sem obrigação + aniversário, aniversários no Hoje, quem fez cada proposta, vídeo em qualidade máxima |
| 11/11/2026 | v2.2: vídeos no diário (F-03), medidor de espaço, Pix no fim da área do tutor, cliente completa os próprios dados e os do pet, Pix da proposta reorganizado |
| 11/11/2026 | A-04, C-02 e C-05 entregues (v2.1). Área do tutor refeita em abas |
| 10/11/2026 | F-01 entregue (v2.0). Identidade visual aplicada no painel. Corrigido: nome do tutor salvo pela metade |
| 10/11/2026 | Entrou A-04 (trocar senha de usuários). F-01 com acesso por link pessoal (sem SMS). C-03 e C-04 decididos: não fazer agora |
| 10/11/2026 | C-01 entregue (v1.2). C-03 pausado (só no plano Pro). Entraram C-05, F-01 (área do tutor) e F-02 (diário do pet) |
| 10/11/2026 | Criado com A-01, A-02, A-03 (Bruno) e C-01 a C-04 (observados) |

## v2.8 (17/11/2026)
- **L-33 · Cabeçalhos de segurança**: `public/_headers` ganhou `Content-Security-Policy` (só o próprio site, o Supabase do projeto, imagens/vídeos `data:`/`blob:`; sem scripts de terceiros, sem iframes) e `Strict-Transport-Security`. Os testes automáticos agora servem as páginas com esses mesmos cabeçalhos e falham se algo for bloqueado.
- **L-34 · Aceite atômico**: o aceite do tutor roda numa função do banco (`portal_aceitar`): atualiza a proposta e remove os pets que ficaram de fora numa única transação (tudo ou nada). Migração `20261117100000`.
- **L-07 · Cópia do banco**: Edge Function `backup` (JSON de todas as tabelas, protegida por `BACKUP_TOKEN`; desligada enquanto o segredo não existir) + `scripts/backup.sh` (salva `petlar-AAAA-MM-DD.json` numa pasta, guarda as 12 últimas). `backups/` está no `.gitignore`: os arquivos têm dados pessoais. **Fotos do Storage não entram** na cópia.
  - Para ligar: (1) no Supabase → Edge Functions → Secrets, criar `BACKUP_TOKEN` com 24+ caracteres aleatórios; (2) no notebook, salvar o mesmo valor em `~/.petlar-backup-token`; (3) rodar `scripts/backup.sh "<pasta PetSister>/backups"`; (4) agendar (launchd/cron) 1×/semana.

## v2.9 (18/11/2026)
- **Respostas por botões**: no lugar da lista longa, quatro botões no topo com contagem (Cobrar, Reconfirmar, Aguardando, Paradas). Mostra só o grupo escolhido; lembra a última escolha. Em Reconfirmar, filtro de prazo: Hoje / Até 3 dias (padrão) / Até 7 dias.
- Organização do Supabase: o projeto `pet-lar` foi transferido para a organização "Pet Lar" (mesmo ID e URL; a integração com o GitHub foi desconectada antes).

## v2.10 (19/11/2026)
- **L-37 · `public/css/tokens.css`**: todas as cores da marca num arquivo só, carregado antes dos outros CSS no painel e na área do tutor. As cores soltas iguais a um token viraram `var(--…)` (79 trocas); os `:root` antigos de `gerador.css`, `app.css` e `portal.css` saíram. Sem mudança de cor.
- **L-36 · Escalas**: letras em 8 degraus (`--fs-1`…`--fs-8`: 12, 13, 15, 17, 20, 24, 28, 40), cantos 12/16/999 (`--r-p`, `--r-g`, `--r-pill`; exceção: a ilustração da casa no portal, 40), botões em 3 alturas (`--h-p` 32, `--h-m` 44, `--h-g` 52). Aplicado em `app.css` e `portal.css`; o layout do PDF (`gerador.css`) ficou como estava.
- **L-38 · Pesos de fonte**: Lato só tem 400/700/900; os 500/600/800 viraram o peso real mais próximo.
- **L-35 · Foco nas janelas**: `U.prenderFoco()` — ao abrir uma janela o foco entra nela, Tab/Shift+Tab não saem, Esc fecha e o foco volta para onde estava; título ligado por `aria-labelledby`. Vale para todas as janelas do painel e do portal e para o visor de fotos.
- **L-39 · Título repetido**: no celular, o nome da tela na barra de cima fica oculto enquanto o título grande da página está visível e reaparece ao rolar.
- Testes: 224/224 (webkit), 222/222 (chromium), 104/104, 21/21; varredura visual sem problemas.

## v2.11 (27/11/2026)
- **L-40**: rótulos (campos, resumo do painel, ficha, tabelas do manual) sem MAIÚSCULAS e sem espaçamento largo; o PDF da proposta não mudou. "Reduzir movimento" do aparelho desliga animações e rolagem suave (`tokens.css` + `U.suave()`).
- **L-41**: apagado `logo-petlar.png` (498 KB, sem uso); `logo-petlar.webp` de 190 KB → 91 KB (700 px, nítido no PDF).
- **L-42**: `scripts/versionar.mjs` roda no deploy (`wrangler.jsonc` → `build.command`): põe `?v=<impressão>` em todos os imports e no `index.html`, e só então troca o cache de `/js/*` e `/css/*` para 1 ano (`immutable`). Se o script não rodar, fica `no-cache` como antes. Testado com `wrangler deploy --dry-run` e com os testes rodando na versão montada.
- **L-45**: removido código sem uso (`squareImage`, `U.squareBlob`); filtro "criada entre" usa o dia de Balneário (antes podia errar 3 h à noite); `config.toml` sem o endereço antigo e com nota de por que o cadastro fica ligado (o botão "Primeiro acesso" depende dele); contador de acessos do tutor passa a contar no máximo 1 visita por hora (**pendente publicar a função `portal`**: ver abaixo).
- **L-46**: nada a mudar — a policy `admins_sel` já usa `(select …)` e o índice `pets_nome_trgm` serve à busca por nome quando houver mais pets.
- **Pendente**: depois da troca de organização, o conector do Supabase do Claude não enxerga mais o projeto `pet-lar`. Para publicar a nova `portal` é preciso reconectar o conector dando acesso à organização "Pet Lar".

## v2.11.1 (27/11/2026) · correções achadas no teste com dados reais
- **Tutor duplicado ao salvar proposta**: em 26/11 a "Bruna" foi cadastrada 12 vezes (20h05–20h44). Cada tentativa criava o tutor e depois travava num pet sem nome (`p.nome.trim`). Agora: (1) antes de criar um tutor, o painel procura alguém com o mesmo WhatsApp (`db.tutorPorWhats`, compara os 9 últimos dígitos) e usa esse cadastro; (2) pet sem nome/raça vindo do banco não trava mais a proposta.
- **Erro ao sair de Propostas durante o carregamento** (`#funil`/`#lista` nulos): a tela confere se ainda está aberta antes de desenhar.

## v2.12 (27/11/2026) · Financeiro novo e telas mais diretas
- **Limpeza de dados** (feita pelo painel, com confirmação do Bruno): 11 tutoras "Bruna" vazias, rascunhos PL-2026-049/051/032 e o pet de teste "ZZ Pet" (3 registros de diário e 2 fotos). Ficaram para decidir: Bruna 51 × Bruna 47 e Fábio 45 × Fábio 41.
- **Financeiro** reescrito (`pages/financeiro.js`): botões A receber / Recebido / Resumo; um cartão por serviço com sinal e saldo juntos (pagos com ✓); grupos Vencido / Vence nesta semana / Depois; busca; **Recebi** já preenchido (Pix, valor, hoje) e com pagamento parcial (`db.receberParcela` divide a parcela e deixa o "Restante" em aberto); **Cobrar** sempre visível, com Pix copia e cola; Recebido por forma e por dia; Resumo em frases (vendido × entrou, comparação com o mês anterior, média por serviço); desfazer com confirmação. Filtros trocados por busca.
- **Barra de baixo** (gestão): Hoje, Propostas, Respostas, Agenda, Financeiro + Mais (Pets, Tutores, Completar, Configurações, Como usar).
- **Hoje**: "Aguardando resposta" conta só as vivas (as paradas aparecem à parte); a lista de cobrança virou um atalho para Respostas.
- **Propostas**: cartões de "Enviada" com 2 botões (Cobrar e **Respondeu?** → Aceitou / Recusou / lembrar depois).
- **Proposta aceita** abre como resumo do serviço (`servico.js` ampliado para gestão: valores, parcelas, Editar proposta). Formulário em `#/proposta/<id>/editar`.
- **Pet** abre como perfil (cuidados em destaque, próximo serviço); formulário em "Editar ficha".
- **Tutor**: contato e ações no alto, formulário em "Editar dados", aviso de cadastro repetido pelo WhatsApp (`db.outrosComWhats`).
- **Configurações**: registro de erros só para administrador.
- Corrigido: CSS da aba Respostas (`#abas`) apertava os botões da aba Pets; agora `.resp-abas`.
- Teste falso (`fake-supabase.js`) ganhou `maybeSingle()`.

## v2.12.1 (30/11/2026) · pet sem nome não era gravado
- Conferência pedida pelo Bruno ("o pet de uma das Brunas sumiu"): a limpeza de 27/11 apagou só o "ZZ Pet" (sem tutor); nenhum outro pet sumiu (comparado com a leitura feita antes da limpeza). A PL-2026-060 (Bruna 51) foi salva em 25/11 com **2 gatos sem nome**, e o painel não gravava pet sem nome/raça/foto: o pet nunca existiu no banco.
- Correção: todo cartão de pet da proposta vira pet (mesmo sem nome), desde que o tutor já exista. Teste novo.
- Mesmo problema em 9 propostas / 12 pets (PL-027, 034, 060, 062, 065, 067, 068, 069, 073): **aguardando autorização** para criar esses pets e ligá-los.

## v2.13 (30/11/2026) · Agenda no celular
- Cor por serviço em tokens (`--svc-hosp` terracota, `--svc-vis` azul, `--svc-banho` verde), usada nas etiquetas (pills) e na agenda.
- Celular: cada dia mostra selos com ícone + número por tipo (casa = hóspedes, pegada = visitas, gota = banho), hoje com o número destacado, dias do mês seguinte mais visíveis; dia escolhido com resumo ("2 hospedados · 1 visita") e marcos "chega / vai embora / 1º dia / último dia".
- Visão **Lista** (lembrada no aparelho): só os dias com serviço; no mês atual, de hoje até 30 dias depois (passa para o mês seguinte).
- Computador: barras com a cor do serviço e borda à esquerda.
- Configurações: campos de dias aparecem com o valor padrão em vez de vazios.

## v2.14 (30/11/2026) · ordenar em todas as listas e revisão das abas
- **Dados**: criados e ligados 13 pets sem nome que nunca tinham sido gravados (PL-027, 034, 060 ×2, 062, 065, 067, 068, 069 ×2, 073 ×2, 074), com autorização do Bruno.
- **Ordenar** (`filtros.js`, opção `ordens`): seletor ao lado de Filtros, lembrado por tela. Propostas (ordens do banco: recentes, antigas, valor, A–Z; na tela: serviço mais próximo, situação), Respostas, Financeiro/A receber, Pets, Tutores. Tela sem filtros mostra só o Ordenar.
- **Propostas**: filtro "Em aberto" (rascunho + enviada) como padrão; contagem em cada botão; taxa de aceite virou uma frase.
- **Respostas**: padrão "serviço mais próximo"; texto do topo mais curto.
- **Hoje**: "Serviços hoje" abre a Agenda em Lista; "Completar cadastros" só com o que trava (WhatsApp, pet sem nome, proposta sem tutor/data).
- **Pets** (Todos): atalho Cães/Gatos, próximo serviço na linha, contagem; carrega tudo e mostra de 30 em 30.
- **Tutores**: último serviço, total contratado, "cliente fiel" (2+ aceitas).
- **Completar cadastros**: um tipo por vez (botões com contagem), "não sei" tira o item da lista e da contagem neste aparelho (`db.ignorar`), com "Mostrar de novo".
- **Proposta**: passo 4 (Ajustes e recado) recolhível com resumo, abre sozinho quando tem algo e lembra a escolha; total na barra de baixo do celular; no celular só o Enviar de baixo; "Nome do pet (se não souber, deixe em branco)".
- **Aceite**: abre a mensagem de confirmação para o tutor com o link da área do tutor (cria o link se não existir) — `acoes.confirmarNoWhats`.
- **Configurações**: atalhos para Pix, Contato, Operação, Acessos e Minha conta.
- Teste falso: relação pets → proposta_pets. Testes: 261 (Safari), 257 (Chrome), 104, 21.

## v2.15 (30/11/2026) · cópia do banco pelo painel
- Configurações › **Cópia do banco** (administrador): `db.copiaDoBanco()` lê as 11 tabelas com a sessão do administrador e baixa `petlar-AAAA-MM-DD.json` (sem fotos). Não precisa de senha extra nem do conector.
- Hoje: lembrete "Fazer a cópia do banco" quando a última cópia neste aparelho tem 7 dias ou mais (ou nunca foi feita).
- O backup automático pelo notebook (função `backup` + `configurar-backup.command`) continua disponível, mas depende de alguém criar o segredo `BACKUP_TOKEN` no painel do Supabase — o Claude não pode digitar segredos.
- Conector Supabase do Claude: ainda só enxerga a organização "Acompanhamento de Metas"; o projeto `pet-lar` (organização "Pet Lar") responde "sem permissão".

## v2.16 (01/12/2026) · menos abas (aprovado pelo Bruno)
- Barra: **Hoje · Propostas · Agenda · Clientes · Financeiro** + Mais (Configurações, Como usar, Sair). Assistente: Hoje · Agenda · Clientes.
- **Propostas** com seções (`U.secoes`, `A.SEC_PROP`): Em aberto (`#/propostas`), Cobrar (`#/cobrar`), Reconfirmar (`#/cobrar/reconfirmar`), Todas (`#/propostas/todas`, botões por situação, inclusive "Sem resposta"). Contagem em cada seção (`A.contarSecoesProp`). O número na aba Propostas = quantos cobrar agora. "Por cliente" removido (histórico na ficha do tutor; ordenar Tutores por quem mais contratou).
- **Clientes** com seções (`U.secCli`): Tutores (`#/tutores`), Pets (`#/pets`), Incompletos (`#/completar`, só gestão, com contagem). `#/clientes` abre a última seção usada.
- Teste do portal: horários do diário de exemplo ficaram a minutos do teste (falhava logo depois da meia-noite).

## v2.17 (03/12/2026) · gato sem passeio e pets exóticos
- **Gato sem passeio:** o texto de abertura da hospedagem e do pacote só fala de passeio quando há cão que passeia (`walkers()`); "sem passeio" no pet adicional só aparece para cão.
- **Exótico:** nova espécie `outro` (o bicho fica em `raca`, rotulado "Qual bicho?"). Sem porte e sem passeio. Visitas: preço normal, 2º pet em diante +R$ 15. Hospedagem: linha de gato da tabela + aviso para conferir. Banho: fora (aviso; se só houver exótico, a proposta pede Visitas). Itens inclusos falam de limpeza de gaiola/aquário.
- Ajudantes novos em `ui.js`: `ESPECIE`, `tipoPet`, `descPet`, `iconePet`, `semNomePet`; ícone `exotico`. Filtros de Pets e Agenda com Exótico.
- Diário (painel) e área do tutor: botão/rotina de passeio só com cão; xixi e cocô somem para exótico.
- **Banco:** migração `20261203120000_petlar_especie_exotico.sql` (libera `especie = 'outro'`). **Precisa ser aplicada** antes de salvar um exótico.

## v2.18 (04/12/2026) · visita guiada e área do tutor nova (aprovado pelo Bruno)
Motivo: área do tutor sem uso real (só 7 registros de teste no diário, 1 link). A Lari achava difícil achar o botão e lembrar de alimentar.
- **Lado da Lari:** Hoje abre com `cardVisita` (antes dos números): fotos, status ("Nada marcado ainda" / "N coisas marcadas · falta avisar" / "Resumo enviado às HH:MM") e botão grande (Começar visita / Registrar o dia / Continuar e avisar / Abrir o dia). Depois das 17h, sem resumo, o cartão fica terracota.
- **Visita** (`pages/diario.js`): botões grandes (`botoesDoDia`: chegou/saiu na hospedagem, passeio só com cão, xixi/cocô fora para exótico, remédio quando há medicação ou hospedagem) que ficam verdes com a hora; foto/vídeo e recado como botões largos; barra fixa **Terminar e avisar {tutor}** com texto editável e o link da página (`db.linkTutorGarantido`: cria ou renova o link). Envio marcado no aparelho (`petlar_resumo:{id}:{dia}`).
- Fotos e vídeos voltam para o painel (`MIDIA_NO_PAINEL = true`).
- **Tutor** (`portal.js`): página única, sem abas nem aceite. Topo com os pets e status; avisos; Hoje (tira de fotos, rotina, recados, ver tudo); Fotos (6 + ver todas); Dias anteriores (`details`); Próximos; Ficha dos pets; Pagamentos; Anteriores; Seus dados; rodapé com privacidade; botão fixo do WhatsApp. Detalhes (`?ver=pet|orc|fotos&id=`) com voltar que devolve a rolagem.
- **Função `portal`** (v16, publicada): abrir o link registra o aceite sozinho; contador de 1 visita por hora (D-04) também foi junto.
- Despesas no Financeiro: **descartado** (Bruno, 04/12).
- **v2.18.1 (04/12):** botão "Mandar só o link da página" na visita (`#dLink`). Teste de todas as telas no celular (390 px, dados reais, sem gravar): sem rolagem lateral e sem erros; alvos de toque maiores (nomes em Incompletos, "Ajustes e recado", "Seus dados" e "Privacidade" na página do tutor).

## v2.19 (10/12/2026) · tabela v2.4 (decisões do Bruno)
- `T.visita` 70 → **60**; `segundaVisita` 0,40 → **0,50** (2ª do dia R$ 30).
- `T.hosp` = P 100 · M **120** · G **140** · GG **160** · gato 100. `soFimDeSemana(a, n)`: até 4 dias, todos entre sexta e segunda, com sábado ou domingo → todas as diárias ×1,2 (não soma com feriado; `R.fds`, nota interna).
- **Visita estendida**: saiu `T.estendida` (150). Usa `T.hosp` por porte, pet a mais 60% (mais caro primeiro), ×1,2 no sábado/domingo (`ehFds`) ou feriado, sem somar.
- `S.cobrarDesloc` (padrão sim): checkbox no passo 1 quando fora de BC; desmarcado zera o deslocamento.
- `S.mostrarDesc` (padrão sim) e `adds[].mostrar`: o que fica escondido é embutido proporcionalmente nos itens do PDF (`detailOf`), sem "de R$", e a soma das linhas bate com o total. Também vale para a imagem e a mensagem do WhatsApp.
- Testes de preço: 34 (30 valores + 4 de PDF).

## v2.20 (13/12/2026)
- Reconfirmar › **Resolveu sem a gente**: proposta `enviada` ou `expirada` vira `recusada` (com `reconfirmada_em`) e mostra Desfazer. Antes só gravava `reconfirmada_em`, então quem não tinha respondido continuava em Em aberto/Cobrar.
- `cobrar.js`: a mesma proposta pode estar em "Cobrar" e em "Reconfirmar" como objetos diferentes; depois de uma ação, os dois ficam iguais (antes "Chamar" ou "Resolveu" numa proposta sem resposta podia não tirá-la da lista na hora).

## v2.21 (13/12/2026) · sem repetições (Bruno: "organize como acharmos melhor")
Análise das abas: a mesma proposta enviada aparecia em até 4 lugares (Em aberto, Cobrar, Reconfirmar e Todas › Enviadas), e a tela Hoje repetia números das próprias listas.
- **Propostas:** `SEC_PROP` = A fazer (`#/propostas`) · Aguardando (`#/propostas/aguardando`) · Todas (`#/propostas/todas`). `A.fila(env, rec, set)`: "Serviço chegando" (até `reconfirmar_dias`, padrão 2) tem prioridade; o resto passa pelo `agrupar` (agora/recentes/adiadas/antigas). `cobrar.js` desenha A fazer e Aguardando; `propostas.js` ficou só com Todas. Endereços antigos (`#/cobrar`, `#/cobrar/reconfirmar`, `#/propostas/aberto`) redirecionam.
- Saiu o filtro Hoje/3/7 dias de Reconfirmar: o prazo é o de Configurações, assim o número de A fazer é o mesmo no menu, na seção e na tela Hoje.
- **Badge** do menu = `fila().aFazer`.
- **Hoje:** saíram os números "Serviços hoje" e "Próximos 7 dias" (repetiam as listas) e o aviso de rascunhos (está em A fazer). Ficam "Propostas em aberto" e "A receber". Atalho único "N propostas pedem mensagem". Próximos 7 dias mostra 4 e leva para a Agenda em Lista.
- "Terminar depois" no envio leva para Todas › Rascunho.
- Dados: PL-2026-064 (Dani) passou para recusada (clique antigo em "Resolveu sem a gente").
- Mantido de propósito: atalhos (Hoje → Incompletos, Configurações → Como usar, visita → link do tutor) e o resumo do serviço aceito com as parcelas (contexto, não lista repetida).

## v2.22 (14/12/2026)
- Proposta de banho (`incBanho` e texto de abertura): "Banho e secagem silenciosa" → **Banho e tosa** (subtítulo "Sem fila e sem latido de outros cães"); "Sem estresse" → **Ambiente que não estressa seu pet**; abertura sem "sem barulho". Motivo: a Larissa ainda não tem secador silencioso.

## v2.23 (14/12/2026)
- `R.porBanho` = total ÷ número de banhos (já com desconto e deslocamento), quando o serviço é banho e há mais de 1 banho. Aparece no PDF ("sai R$ 102,50 por banho · 4 banhos", no lugar do selo), na comparação de duas opções, na imagem e na mensagem do WhatsApp. Teste de preço novo (35/35).
- **v2.23.1:** corrigido erro que impedia abrir propostas com **duas opções de banho** (ex.: PL-2026-118 da Rose): a conta do valor por banho (`vb`) era usada antes de existir. Teste novo cobre o caso (preços 36/36).

## v2.24 (21/12/2026) · equipe e tabela de preços (pedido do Bruno)
- **Corrigido:** ao editar uma proposta, o WhatsApp do tutor não aparecia. A proposta guardava uma cópia do número; agora ele vem do cadastro do tutor (o mais atual).
- **Nível "Quem cuida"** (login de quem trabalha com a Pet Lar): só Agenda (avisos de quem entra e sai hoje e amanhã), Pets (ficha de cuidados + primeiro nome do dono, **sem telefone**, para não ter concorrência) e A receber. Endereço só aparece em visita na casa do tutor. Vê só os serviços em que foi escalada, de 60 dias atrás em diante.
- **Segurança no banco:** quem cuida não lê nenhuma tabela. Tudo chega por uma função (`cuidador_servicos`) que devolve só os campos permitidos. Fotos só dos pets dos serviços dela.
- **No orçamento (só gestão):** caixa "Quem cuida" com pessoa, valor fixo ou % do total, conta "ela recebe / fica para a Pet Lar" e recado só para ela. Também no resumo do serviço aceito, com "Marcar repasse como pago".
- **Financeiro › Repasses:** a pagar por pessoa, "Paguei"/"Desfazer", sem valor definido, pagos.
- **Tabela de preços** (menu Preços): a mesma tabela do gerador (agora num arquivo só, `js/tabela.js`), com exemplos por número de dias.
- **Banco:** migração `20261221120000_petlar_cuidador.sql`. Enquanto não for aplicada, o painel esconde "Quem cuida" e Repasses (o resto funciona normal).
- **21/12, 17h30:** migração aplicada no Supabase pelo conector (nome `petlar_cuidador`). Conferido: 5 colunas novas em propostas, 6 funções, política das fotos, nível `cuidador` aceito, visitante sem login não chama as funções. Conferido no ar (celular): aba Repasses, nível "Quem cuida" em Acessos, caixa Quem cuida no orçamento, telefone preenchido ao editar, Tabela de preços sem rolagem lateral.
- Testes: `tests/test_equipe.py` (50 checagens, celular).
- **CI (GitHub › testes):** falhava desde antes porque o teste de preços usa chromium e só o webkit era instalado. Agora instala os dois e roda também o teste da equipe.
- **Supabase Preview (GitHub):** continua acusando falha porque as migrações aplicadas pelo conector ganham um número de versão diferente do arquivo do repositório. Não afeta o site.
- Manual: completadas no histórico as versões 2.11.1, 2.12.1 e 2.18.1, que faltavam.

## v2.25 (21/12/2026) · aceitas, quem cuida nas listas e acertos (pedido do Bruno)
- **Propostas › Aceitas** (nova seção, entre Aguardando e Todas): Acontecendo agora (padrão, com "dia 3 de 7", "vai embora hoje"), Próximas ("começa amanhã", "em 4 dias"), Terminadas e Todas, com contagem. Filtro por quem cuida (Todos · Larissa · cada pessoa) e busca. O número na seção é quantos serviços estão acontecendo hoje.
- **Etiqueta de quem cuida** nas listas (Aceitas, Todas, Agenda). Sem ninguém escalado = "Larissa".
- **Agenda por pessoa:** botões Todos · Larissa · (nome) na Agenda (mês e lista); a escolha fica lembrada. O aviso de capacidade continua contando todos os hóspedes.
- **Quem cuida vê só o repasse dela**, nunca o valor do cliente (confirmado por teste).
- **Repasses = conta por pessoa:** cuidados já feitos + reembolsos − adiantamentos = para mandar agora. Botões + Reembolso, + Adiantamento, Dar baixa/Desfazer/Apagar por linha e **Acertar** (baixa em tudo; adiantamento a mais vira crédito "Sobra do acerto de dd/mm"). Quem cuida vê a mesma conta em A receber.
- **Banco:** tabela `repasse_lancamentos` (gestão mexe, quem cuida só lê os próprios) e `cuidador_servicos` passa a trazer também cuidados antigos ainda não pagos. Migração `20261221200000_petlar_acertos.sql`, aplicada pelo conector em 21/12 (`petlar_acertos` e `petlar_cuidador_servicos_pendentes`).
- Testes: test_equipe 68/68 (webkit e chromium), app 280/280, portal 92/92, preços 36/36.

## v2.26 (21/12/2026) · editar acesso e fichas dos pets (pedido do Bruno)
- **Corrigido:** em Configurações › Quem tem acesso não dava para editar nada além do nível. Agora **editar** abre nome e e-mail (e-mail em minúsculas, validado, sem repetir). Trocar o e-mail leva junto serviços e repasses (as ligações no banco são "on update cascade"). O próprio e-mail fica travado. A pessoa entra com o novo e-mail por "Primeiro acesso" ou senha provisória.
- **Fichas dos pets** (`#/fichas`, nova): pets das propostas aceitas como cartões. Direita/Preencher abre só o que falta (foto, nome, raça, idade, porte, alimentação, remédios, comportamento, limitações, veterinário) com botões rápidos; esquerda/Depois pula. Barra "N de M fichas completas", contador do que foi completado agora, aviso "Ficha completa 🎉", tela final com "Ver de novo". Ordem: quem está/vai chegar primeiro. Atalhos em Propostas › Aceitas e Clientes › Incompletos.
- Testes: `tests/test_fichas.py` (20, webkit e chromium; inclui arrastar com o dedo) e no CI. app 280/280, equipe 68/68, portal 92/92, preços 36/36.



## v2.27 (21/12/2026) · busca, telefone, enquadrar, fichas e relatório de visita em espera (pedido do Bruno)
- **Relatório de visita em espera:** chave `DIARIO_ATIVO` em `js/config.js` (false). Some o botão da visita no Hoje (o cartão só abre o serviço), "Abrir diário" no serviço, "Diário do serviço" no menu da proposta, a seção Diário na ficha do pet e, na página do tutor, Hoje/Fotos/Dias anteriores. `#/diario/...` abre o serviço. Mensagens para o tutor não falam em diário. Código e dados ficam; os testes antigos ligam a chave só dentro do teste.
- **Fichas:** Todos · Já ficaram aqui · Ainda não vieram (com contagem), "Tutor: **nome**", etiqueta já ficou / ainda não veio, "Depois" vai para o fim da fila (lembrado na sessão) e contador "N para depois".
- **Busca:** `busca_ids` no banco (unaccent + pg_trgm, pelo pet, telefone só com números sem +55) em Propostas › Todas, Clientes › Tutores e Pets e na escolha do tutor; sem a função, volta à busca antiga. No aparelho, `U.casa` (Aceitas, Agenda, Financeiro, filtros de Clientes).
- **Telefone:** `U.fmtFone` ao sair do campo (painel e página do tutor) e em `saveTutor`; no banco `fmt_fone` + gatilho `tutores_fone`.
- **Enquadrar a foto** (`js/recorte.js` refeito): foto inteira, círculo móvel com alça, pinça, barra (− afasta, + aproxima), Mostrar a foto toda, Centralizar, Girar, prévia; recorte seguro no Safari.
- Migração `20261221230000_petlar_busca_fone.sql`. Testes: `tests/test_busca_foto.py` (26) no CI.

## 24/12/2026 · banco da v2.27 aplicado e conta da Letícia lançada
- **Banco (pelo conector):** `busca_ids` (busca nova), gatilho `tutores_fone` (todo telefone novo no padrão) e padronização dos telefones já cadastrados (102; só o número argentino ficou internacional). Conferido no ar: buscar "chloe" em Propostas › Todas acha as 2 propostas da Chloé.
- **Letícia (dados do chat "Recebíveis Letícia"):**
  - Escalada com valor fixo: PL-2026-126 Pablo Emilio R$ 220 · PL-2026-086 Hazel R$ 332,50 (era 55%) · PL-2026-112 Chloé R$ 231 (7 das 15 diárias) · PL-2026-070 Ringo R$ 468 (6 das 19; a confirmar se é 50%, R$ 234) · PL-2026-122 Mayte R$ 350 (proposta ainda como **enviada**). PL-2026-113 Luiz Inácio R$ 50 já estava no painel.
  - Recado para ela em cada um com as diárias dela.
  - Lançamentos: Pacote 1 (R$ 218, até 13/12) como já pago; 12 Pix de 16/12 a 23/12 (R$ 597) como adiantamentos em aberto.
  - Conta no painel: R$ 50 feito − R$ 597 adiantado = adiantou R$ 547 a mais; R$ 1.251,50 dos 4 cuidados que vão acontecer (+ R$ 350 da Mayte quando for aceita).

## v2.28 (24/12/2026) · conta de quem cuida com o todo (pedido do Bruno)
- Bruno: os valores da Letícia já são o total que ela recebe por cuidado (Ringo fica R$ 468). Organizar quanto já pagou e quanto adiantou.
- Repasses › conta da pessoa: **Total combinado** (já feitos + ainda vão acontecer + reembolsos) · **Já pago** ("pelos cuidados já feitos" e "adiantado para os próximos") · **Falta pagar**; embaixo, quanto já dá para mandar agora. O número da aba Repasses é o "falta pagar". Quem cuida vê o mesmo em A receber.
- Letícia hoje: total R$ 1.301,50 (sem a Mayte, que está como enviada) · pago R$ 597 (R$ 50 pelos feitos, R$ 547 adiantado) · falta R$ 704,50. Com a Mayte aceita: total R$ 1.651,50 · falta R$ 1.054,50.
- Testes do app que dependiam da data de hoje (24 e 25/12 são feriado na tabela) passam a usar um dia comum.

- **24/12, 10h30 (confirmações do Bruno):** Mayte (PL-2026-122) aceita, com a Letícia (R$ 350). Luiz Inácio (PL-2026-113): só 1 diária com a Letícia, R$ 50, já pago num dos Pix (recado "Sua diária: 1"). Todos os Pix são adiantamento (o de R$ 15 de 22/12 é outro, fica). Conta fechada: total R$ 1.651,50 · pago R$ 597 (R$ 50 pelos feitos, R$ 547 adiantado) · **falta R$ 1.054,50** · Pacote 1 R$ 218 à parte (total já pago R$ 815).

## v2.29 (26/12/2026) · ver a senha e calendário de quem cuida (pedido do Bruno)
- **Olho na senha:** todo `input[type=password]` (login, primeiro acesso, nova senha, troca obrigatória, Minha conta) ganha um botão de 44 px que alterna mostrar/esconder (olho riscado quando a senha está à mostra). Feito uma vez em `app.js` (observa a tela e aplica nos campos novos).
- **Calendário de quem cuida:** o pedido foi "login de assistente", mas o nível Assistente já tem a Agenda completa; quem não tinha calendário era o login da equipe (Quem cuida). Na Agenda dela: Lista · Calendário (lembra a escolha). Mês com o número de pets por dia, bolinha verde (entra) e terracota (sai), hoje marcado, toque no dia para ver a lista, setas para trocar de mês. Sem telefone do tutor.
- Testes: equipe 79/79 (calendário e olho no login); app 280/280 (o teste da troca de senha passou a clicar no botão de salvar, não no olho).


## v2.30 (26/12/2026) · revisão de uso pelos três perfis (pedido do Bruno: "simule cada usuário, teste tudo e já implemente as melhorias")
**Como foi feita:** cópia anônima dos dados reais (nomes trocados, nada gravado no banco) rodando no painel em tela de iPhone (390 px, Safari), entrando como **Administrador/Gestora**, **Assistente** e **Quem cuida**. 50 telas abertas, todas as buscas, botões e filtros tocados. Nenhum erro de JavaScript. As buscas por nome com e sem acento, nome errado, telefone em qualquer formato, número da proposta, pet + tutor ("hazel caio") e sobrenome funcionaram.

| # | O que achei | Quem sentia | O que mudou |
|---|---|---|---|
| 1 | A busca dos Pets só aparecia na aba Todos | Larissa, assistente | Busca sempre à mostra; ao digitar, a lista vai para **Todos** |
| 2 | Assistente abria Propostas › Aceitas (com valores) e o editor de proposta nova pelo link | Assistente | Aceitas, Nova, Duplicar e Enviar voltam para Hoje (o banco já não mandava valores; agora a tela também não abre) |
| 3 | Na ficha do tutor, a assistente via orçamentos **enviados** em "Serviços confirmados" | Assistente | Só os aceitos |
| 4 | Gestora via "por larissatrindadedcastro" e "irma" no lugar do nome de quem cuida (o banco só deixa ela ler a própria linha de acessos) | Larissa | Função nova `equipe_nomes` (**aguarda sua autorização**, ver abaixo) e, enquanto isso, apelido curto do e-mail ("Larissatrin…") |
| 5 | Emoji 🐾 aparecia azul no iPhone (atalhos das Fichas, saudação de quem cuida) | Todos | Ícone desenhado no lugar (as mensagens de WhatsApp continuam com 🐾) |
| 6 | Fichas dos pets só se achava por Aceitas ou Incompletos | Larissa, assistente | **Mais → Fichas dos pets** |
| 7 | Hoje não dizia quem está cuidando de cada pet | Larissa | Etiqueta de quem cuida nos cartões de Hoje |
| 8 | "R$" quebrava sozinho numa linha nos números grandes de A receber | Quem cuida | Número em uma linha só, tamanho ajusta à tela |
| 9 | Botões de situação de Propostas › Todas rolavam para o lado e escondiam "Recusadas" e "Sem resposta" | Larissa | Quebram linha (o mesmo nos botões de quem, nas Fichas) |
| 10 | Ficha do pet para quem cuida mostrava "Não informado" seis vezes | Quem cuida | Mostra só o que tem, "Ainda sem: …" e "Dúvida sobre X? Fale com a Larissa" |
| 11 | "Recebido no mês" de quem cuida não contava os Pix de adiantamento (a Letícia via só os R$ 218 do Pacote 1, sem os R$ 597 de Pix) | Quem cuida | **Já recebido**: R$ 597 · 12 Pix · além de R$ 218 acertados |
| 12 | **Acertar** dava baixa em tudo, mas não guardava o Pix que você mandou: o histórico de quanto já pagou ficava incompleto | Bruno, Larissa | Acertar registra "Pix do acerto de dd/mm" (já acertado) e a conta mostra **Desde o início, você já pagou R$ X** (Letícia hoje: R$ 815 = 597 + 218) |
| 13 | Saudação de quem cuida era genérica | Quem cuida | "Oi, Letícia!" (primeiro nome do cadastro de acessos) |
| 14 | Aviso "Proposta enviada" continuava por 3 s ao trocar de tela | Larissa | Não mexi (pequeno) |
| 15 | **Achado na conferência no ar:** logo depois de publicar, o navegador recebeu o `app.js` antigo no endereço da versão nova e guardou assim (esses arquivos ficam guardados por 1 ano). Resultado: o painel continuava na versão anterior mesmo recarregando | Todos | **L-42b:** o app confere o próprio carimbo ao abrir; se não bate com o endereço, baixa de novo sem cache e recarrega **uma vez** (sem risco de ficar recarregando). Teste novo `tests/test_versao.py` (6/6) roda uma cópia carimbada como no ar |

**Precisa da sua autorização (deixei pronto, não apliquei):** *(resolvido em 26/12 às 11h, ver v2.31)*
- Migração `supabase/migrations/20261226030000_petlar_equipe_nomes.sql`: função `equipe_nomes()` que devolve só **e-mail e nome** da equipe para quem tem acesso de gestão/assistente (não devolve nível nem nada mais). O sistema de segurança pediu sua confirmação antes de mexer no banco. O painel já tenta usar a função e, se ela não existir, cai no apelido do e-mail. Para aplicar: me diga "pode aplicar a equipe_nomes".

**Dúvidas para depois (não mudei nada):**
- Aviso de capacidade de hospedagem conta **todas** as hospedagens, inclusive as que estão com a Letícia em outro lugar. Se ela hospeda na casa dela, faz sentido não contar essas no limite da casa da Larissa?
- Hazel (PL-2026-086): proposta de R$ 800 e repasse da Letícia de R$ 332,50 (valor fixo). Vale conferir se bate com o combinado.

**Testes:** app 283/283 · portal 92/92 · preços 36/36 · equipe 95/95 · fichas 21/21 · busca e foto 26/26 · versão 6/6 (todos no Safari, tela de iPhone). Novos: busca dos Pets, botões que quebram linha, ícone do atalho, saudação, ficha sem "Não informado", Já recebido, acertar com Pix registrado, histórico "Desde o início", etiqueta em Hoje, bloqueios da assistente, ficha do tutor só com aceitos, Fichas no Mais, gestora vendo nomes.

## v2.31 (26/12/2026) · respostas do Bruno às pendências da v2.30
| Pendência | Resposta do Bruno | O que foi feito |
|---|---|---|
| Função `equipe_nomes` | "pode aplicar" | Aplicada no Supabase (versão `20261226140144`; o arquivo da migração foi renomeado para esse número). Só quem tem acesso de gestão ou assistente recebe as linhas; o público anônimo não pode chamar. A gestora e a assistente passam a ver "por Larissa", "Leticia" no lugar do apelido do e-mail |
| Aviso de capacidade contava todas as hospedagens juntas | "A Letícia tem um limite de 4 cachorros e a Larissa também" | O limite agora vale **por casa**: a da Larissa (hospedagens sem ninguém escalado) e a de cada ajudante (as escaladas para ela). Com "Todos" na Agenda, o dia acende se qualquer casa passar; escolhendo uma pessoa, só a casa dela conta. O aviso diz o dia e de quem: "27/12 (Leticia: 5)". O limite em Configurações passou de **3 para 4** (mudado no banco) e o rótulo virou "Máx. de hóspedes por dia em cada casa" |
| Hazel R$ 800 x repasse R$ 332,50 | "Bate com o combinado, porque a Hazel não vai ficar todos os dias lá" | Nada a mudar |

**Efeito na agenda real:** hoje (26/12) eram 5 hospedados no total, e a Agenda acendia o aviso (limite 3, todos juntos). Agora: 4 com a Letícia e 1 com a Larissa, dentro do limite. 27/12: 3 + 1. Nenhum dia à frente passa de 4 em nenhuma casa.

**Um limite só para todas as casas:** hoje as duas casas têm 4. Se um dia alguém tiver limite diferente, dá para guardar um limite por pessoa em Acessos (precisa de uma coluna nova no banco).

**Testes:** app 287/287 (4 novos da Agenda por casa: 2 + 2 não acende; ajudante com 4 acima do limite acende e o aviso diz de quem; escolhendo Larissa não acende; escolhendo a ajudante acende).

## v2.32 (27/12/2026) · "Dar baixa" confundia; "quando pagar" não aparecia
**O que aconteceu:** em 26/12, o Bruno tocou em **Dar baixa** nos três cuidados da Letícia que tinham terminado (Chloé PL-2026-112 R$ 231, Luiz Inácio PL-2026-113 R$ 50, Pablo Emilio PL-2026-126 R$ 220), achando que era para dizer que o cachorro já tinha ido embora. Na verdade, "Dar baixa" no cuidado quer dizer "já paguei esse cuidado". Como os Pix dela já estavam lançados como adiantamento, o mesmo dinheiro passou a contar duas vezes e a conta mostrava R$ 501 a menos do que o certo.

**Correção nos dados (27/12, pedido do Bruno):** as três baixas foram desfeitas no banco (`repasse_pago_em` voltou a vazio, só nesses três e só onde estava 26/12). Nada mais foi mexido.

**Ainda para o Bruno confirmar:** dois adiantamentos de R$ 50 lançados em 26/12 (17h35 com data 26/12 e 17h41 com data 23/12). O de 23/12 pode repetir o "Pix 23/12 (sem comprovante)" de R$ 50 que já estava lançado.

**O que mudou no painel:**
| Antes | Agora |
|---|---|
| Cuidado: botão "Dar baixa" | **Paguei à parte**, com confirmação. Se já tem Pix lançado para a pessoa, o aviso diz quanto e manda usar **Acertar**, porque senão conta duas vezes |
| Serviço aceito (gestão): "Marcar repasse como pago" | **Paguei à parte**, com a mesma confirmação (e o botão não fica travado se cancelar) |
| Reembolso/adiantamento: "Dar baixa" e "baixa em dd/mm" | **Já devolvi** / **Já descontei** e "devolvido/descontado em dd/mm" |
| Não havia como ver o que vence em cada data | Bloco **Quando pagar** na conta: "Agora" (o que já terminou, ou o crédito), uma linha por data de fim com os pets e quanto mandar (já abatendo o adiantado) e **Total até dd/mm**, igual ao Falta pagar |
| Pé da conta explicava só reembolso/adiantamento/acertar | Explica quando usar cada botão e que o pet ir embora o painel vê sozinho pela data |

**Testes:** equipe 103/103 (novos: botão e confirmação no serviço, cancelar não marca e não trava, aviso de "conta duas vezes" com Pix lançado, Quando pagar com total igual ao Falta pagar, nomes novos dos botões, sem rolagem lateral) · app 287/287 · portal 92/92 · versão 6/6 · fichas 21/21.

## v2.33 (27/12/2026) · histórico por mês e menos botões nos lançamentos
**Perguntas do Bruno:** o que fazem "Já descontei" e "Apagar"; o que aconteceu quando apertou o botão naquele dia; e quer ver quanto já mandou para a Letícia, quantos cachorros ela cuidou e quanto recebeu, por mês.

**O que o banco mostra (27/12):** nenhum adiantamento tem baixa; o único lançamento com baixa é o Pacote 1 (13/12). Em 26/12 o botão dos lançamentos ainda se chamava "Dar baixa" (o nome "Já descontei" só existiu de 27/12 às 20h15 até esta versão). O painel não guarda histórico de cliques, então não dá para saber se ele foi apertado e desfeito; o certo é que hoje nada está marcado. O que ganhou baixa em 26/12 foram os três cuidados (já desfeitos). Lançamentos novos do Bruno: R$ 50 (26/12, 17h35), R$ 50 com data 23/12 (26/12, 17h41), R$ 300 (27/12, 20h31) e R$ 29 com data 26/12 (27/12, 20h34).

**O que mudou:**
| Antes | Agora |
|---|---|
| Adiantamento em aberto: "Já descontei" e "Apagar" | Só **Apagar**. "Já descontei" tirava o Pix da conta e fazia o Falta pagar subir; não tinha uso no jeito que o Bruno trabalha |
| Reembolso em aberto: "Já devolvi" e "Apagar" | Só **Apagar**. Para devolver, lança o Pix em + Adiantamento e o Acertar junta os dois |
| "Paguei à parte" só marcava o cuidado; o dinheiro não entrava no "Desde o início" | Marca o cuidado **e** guarda o Pix como "Pago à parte (PL-…)" já acertado. Desfazer tira os dois. Esse Pix não aparece repetido em Já pago |
| "Desde o início" contava a "Sobra do acerto" como Pix novo (contava duas vezes) | A sobra não conta como dinheiro novo |
| Não havia histórico | Botões **Conta agora / Por mês**. Por mês: resumo desde o início (pets que cuidou com cachorros/gatos, cuidados, quanto ganhou e quanto recebeu) e um cartão por mês (cuidados e pets pelo nome, ganhou, ainda vai ganhar, reembolsos, recebeu, acumulado no fim do mês, e "Ver os cuidados") |

**Achado na conferência no ar (L-43):** trocar de tela muito rápido (ex.: Hoje → Financeiro) fez aparecer "Não consegui abrir esta tela" no lugar do Financeiro. A tela anterior, ainda carregando, dava erro porque a página já tinha mudado, e o roteador escrevia esse erro por cima da tela nova. Reproduzido nos testes com rede lenta simulada (`window.__FAKE_ATRASO`): 1 em 24 trocas. Correção: cada abertura de tela ganha um número; resultado ou erro de uma abertura antiga é ignorado. Depois: 0 em 72 trocas. Explica parte dos erros antigos da lista "Erros do painel" (vários "null is not an object" em #/hoje, #/agenda, #/propostas).

**Pet sem nome no Por mês:** aparece como "pet de (primeiro nome do tutor)", como já acontece no resto do painel. Mês futuro mostra "Vai ganhar" (o mês atual, "Ainda vai ganhar").

**Regra do mês:** cada cuidado conta no mês em que termina (o Ringo, de 21/12 a 08/01, entra em janeiro). Pix e reembolsos contam pela data deles. Funções novas em `db.js`: `historicoPessoa`, `saiuPara`, `pagarAParte`, `desfazerPago`, `ehAParte`.

**Testes:** app 288/288 (novo: 12 trocas rápidas de tela com rede lenta, nenhuma com erro) · equipe 112/112 (novos: pago à parte guarda e desfaz o Pix, sem duplicar em Já pago; só Apagar nos lançamentos; Por mês com resumo, mês atual batendo com a conta, pets pelo nome, lista do mês, voltar para a conta, sem rolagem lateral) · portal 92/92 · preços 36/36 · versão 6/6 · fichas 21/21.

## v2.34 (27/12/2026) · "Paguei à parte" aparecia em cuidado já pago; R$ 218 como "reembolso"
**Perguntas do Bruno:** por que aparece R$ 218 em reembolso e quando foi lançado; se já pagou aqueles cachorros, por que continua aparecendo "Paguei à parte".

**R$ 218 = Pacote 1.** Lançado por mim em **24/12 às 09h41**, a partir do chat "Recebíveis Letícia": tudo o que o Bruno pagou à Letícia até 13/12 (Pix de 10/12 a 13/12, a ajuda inicial), que ele pediu para ficar fora da conta. O painel só tinha "reembolso" e "adiantamento", então entrou como reembolso já acertado em 13/12. Nunca entrou no que ele deve; só no "Desde o início" (R$ 1.244 = R$ 1.026 de Pix + R$ 218).

**O que mudou:**
| Antes | Agora |
|---|---|
| Todo cuidado não acertado tinha "Paguei à parte", mesmo já coberto pelos Pix | Cada cuidado mostra **pago com os Pix** / **faltam R$ X** / **a pagar** (Pix cobrem do que terminou antes para o que terminou depois, depois de cobrir os reembolsos). O botão só aparece em quem não tem nada coberto |
| Pacote 1 em Já pago como "Reembolso", com Desfazer (que voltaria a cobrar R$ 218) | Aparece como **Pago à parte · Pacote 1…**, com **Apagar** no lugar de Desfazer |
| Por mês: Pacote 1 em "Reembolsos (o que ela pagou)" | Linha **Pago à parte** com a descrição; soma em "Ela ganhou" |
| Um reembolso acertado no mesmo dia em que foi lançado contaria duas vezes no "Desde o início" | Só conta como pago à parte o que foi lançado depois de já pago (`lancadoJaPago`) |

**Letícia hoje (27/12):** pago com os Pix: Luiz Inácio, Chloé, Pablo Emilio e Hazel; Mayte: faltam R$ 157,50. Gabriela e Ringo: a pagar quando terminarem.

**Testes:** equipe 118/118 (novos: coberto sem botão, sem cobertura com botão, meio coberto mostra quanto falta, Pago à parte em Já pago e no Por mês, Apagar no lugar de Desfazer) · app 288/288 · portal 92/92 · fichas 21/21.

## v2.35 (27/12/2026) · Pacote 1 completo e "100% pago" automático
**Pedido do Bruno:** faltaram Pix do Pacote 1 (mandou print com 6 Pix); colocar para mostrar tudo, sem mudar a conta atual. E automatizar o "Paguei à parte": quando já pagou o suficiente de um cachorro, aparecer como 100% pago.

**Dados (pelo conector, 27/12 ~22h45):** o lançamento único "Pacote 1 (ajuda inicial, Pix de 10/12 a 13/12)" de R$ 218 virou 6 lançamentos já pagos, um por Pix: 25/11 R$ 50 · 05/12 R$ 80 · 10/12 R$ 80 · 13/12 R$ 8 · 13/12 R$ 80 · 13/12 R$ 50 = **R$ 348** (os dois que faltavam: 25/11 e 05/12, R$ 130). Tipo "reembolso" já acertado na própria data, como antes: **não muda o que ele deve** (falta pagar continua R$ 850,50); muda o "Desde o início" (R$ 1.244 → R$ 1.374) e o Por mês (novembro passa a aparecer com R$ 50).

**O que mudou no painel:**
| Antes | Agora |
|---|---|
| "pago com os Pix" / "faltam R$ x" em texto | Barra em cada cuidado e **100% pago** (verde) / **N% pago · faltam R$ x** / **a pagar**, calculado sozinho pelos Pix lançados |
| Quem cuida via "a receber" em tudo | Vê **100% recebido** / **N% recebido · faltam R$ x** / **quando terminar**, com a mesma conta |
| 16 Pix soltos em "Reembolsos e adiantamentos em aberto" | **Reembolsos em aberto** separados; os Pix num bloco **Pix lançados** que abre (aberto quando são até 3) |
| Lançamentos já pagos soltos em Já pago | Pix do mesmo pacote juntos: **Pago à parte · Pacote 1 · 6 Pix de 25/11 a 13/12 · + R$ 348**, abre para ver cada um (com Apagar) |
| Por mês listava cada Pix do pacote | "Pacote 1 (5 Pix)" |

**Sem gravar nada sozinho:** o "100%" é só cálculo na tela. Nada é marcado no banco até o Bruno tocar em Acertar (que arquiva em Já pago). Assim um Pix que cobre dois cuidados (ex.: o de R$ 182) não precisa ser dividido.

**Testes:** equipe 122/122 (novos: 100% com barra verde, 60% pago · faltam R$ 100, pacote agrupado que abre com Apagar, quem cuida com 100% recebido e 40% recebido · faltam R$ 150) · app 288/288 · portal 92/92 · fichas 21/21 · versão 6/6.

## v2.36 (27/12/2026) · "tem 2 Letícias" — ouvintes acumulados e telas que se atropelavam
**Pedido do Bruno (23h11):** "vi que tem 2 Letícias, unifique as coisas de repasse em uma só".

**O que o banco mostra:** só existe uma Letícia (`agnescastro1903@gmail.com`): 1 acesso, 9 cuidados (com PL-2026-135 Joice e PL-2026-138 Evelyn, escaladas por ele às 23h06 e 22h54) e 22 lançamentos, tudo no mesmo e-mail. Não havia nada a unificar nos dados. Repasses, Agenda, Aceitas e Hoje mostram uma Letícia só.

**Causa provável (reproduzida):** a lista **Pessoa** do editor, logo depois de escalar. Duas falhas no painel:
1. **L-44, ouvintes acumulados:** Aceitas, Configurações, Completar fichas (4 ouvintes), Preços, Fichas, Diário e a tela de quem cuida ligavam ouvintes de toque na área principal (`#view`) e nunca desligavam. A área era a mesma em todas as telas, então cada visita somava mais um. Prova: o erro `U.$("#cpFile", root).click` da lista "Erros do painel" (em #/fichas) é um ouvinte velho de Completar fichas disparando nas Fichas. Reproduzido em teste no código antigo.
2. **Telas que se atropelavam:** abrir a proposta e tocar em Editar logo em seguida (rede lenta simulada) dava "Não consegui abrir esta tela" em 8 de 10 tentativas: a tela anterior ainda carregando escrevia por cima do editor. E o editor procurava os campos na página inteira (`document.querySelector`), então uma abertura velha podia pôr as pessoas da equipe de novo na lista **Pessoa** da nova (a "segunda Letícia").

**Correções:**
- O roteador troca a área principal por uma nova a cada tela (`#view` clonado vazio). Ouvintes e respostas atrasadas ficam presos na área velha, fora da página.
- No editor, `$`/`$$` procuram primeiro dentro da própria tela, e só na página inteira enquanto a tela está aberta.
- A lista **Pessoa** limpa as opções antes de preencher e não repete e-mail.
- Banco simulado dos testes: `window.__FAKE_ATRASO` também vale para as funções (rpc).
- Se a rota tentar abrir antes de existir a área principal (ainda na tela de entrar), ela espera: some o erro antigo `view.className` da lista "Erros do painel".

**Depois:** editor abre certo 8 de 8 vezes na corrida; troca rápida de telas 0 erros em 24; simulação dos três perfis (50 telas) sem erro de JavaScript e sem rolagem lateral.

**Testes:** fichas 22/22 (novo: Pôr foto abre o seletor uma vez só, sem erro de outra tela; falhava no código antigo) · equipe 123/123 (novo: abrir e editar logo em seguida, sem pessoa repetida) · app 288/288 · portal 92/92 · preços 36/36 · versão 6/6 · busca e foto 26/26.

## v2.37 (28/12/2026) · Pix nas duas opções, A receber por mês, lista Pessoa e regra do sinal/restante
**Pedidos do Bruno (27/12, 23h44):**
1. Na lista de pessoas que "não repete ninguém": cuidou para não apagar só pelo nome, conferindo telefones e afins?
2. "Sempre que alguém reserva a data a pessoa me paga o sinal, e quando entrego o cachorro me pagam o restante; então hoje ninguém me deve nada."
3. No login de quem cuida, organizar a aba A receber mostrando quanto ela recebeu em cada mês.
4. Proposta com 2 opções: o Pix não está indo junto.

**1 · Lista Pessoa.** Não apaga nada do banco: só monta as opções do seletor. Desde a v2.36, a regra é não repetir o mesmo **e-mail** (que é o que identifica cada acesso; a equipe não tem telefone cadastrado). Duas pessoas diferentes com o mesmo nome sempre apareceram as duas; agora aparecem com o começo do e-mail para diferenciar ("Bruna (irma)" / "Bruna (bruna.souza)").

**4 · Pix nas duas opções.** Antes, sem opção escolhida, o PDF dizia "Mando assim que você escolher a opção" e a mensagem não tinha Pix. Agora: PDF com um QR do sinal para cada opção (com o valor) e a chave; mensagem com "*Opção 1* · sinal R$ X (copia e cola)" e "*Opção 2* · sinal R$ Y". Se o sinal for igual nas duas, vai um QR/Pix só. Depois que o cliente escolhe, continua o Pix único da escolhida.

**3 · A receber de quem cuida.** Duas vistas, **Agora** e **Por mês** (lembra a escolhida). Agora: a conta de hoje, cuidados com 100%/N% recebido, reembolsos e os Pix num bloco "Pix recebidos". Por mês: resumo desde o início (pets, cuidados, quanto ganhou, quanto recebeu) e um cartão por mês com o **valor recebido no mês em destaque**, quanto ganhou, reembolsos, Pacote, acumulado no fim do mês e "Ver os cuidados". Nunca mostra o valor do cliente. O desenho do Por mês agora é um módulo só (`js/historico.js`), usado aqui e em Financeiro › Repasses › Por mês.

**2 · Sinal na reserva, restante na entrega.** No banco (28/12): 9 sinais de propostas aceitas e 6 restantes de serviços já terminados estavam como "não pagos" — é o "R$ 3.128 vencido" do Financeiro. Ficou pronto:
- Migração `supabase/migrations/20261228030000_petlar_baixa_automatica.sql`: coluna `pagamentos.auto_em`; o gatilho do aceite passa a criar o **sinal já pago** (Pix, na data do aceite); função `baixa_entregas()` (só gestão) que dá baixa no sinal em aberto das aceitas e no restante de quem foi entregue antes de hoje (com a data da entrega). Parcela que você desmarcar não volta a ser baixada sozinha (`auto_em`).
- Painel: ao entrar (administrador ou gestora), pede as baixas do dia uma vez por dia no aparelho, antes da primeira tela; sem resposta em 2,5 s ou sem a função no banco, segue normal e tenta na próxima vez.
- **Aguardando autorização:** o sistema de segurança automático bloqueou aplicar a migração (muda gatilho e dados de pagamento). Ao aplicar, a primeira entrada no painel dá as baixas dos 15 pagamentos acima.

**Testes:** novo `tests/test_baixas.py` 13/13 (sinal pago com a data do vencimento, restante pago no dia da entrega, entrega de hoje continua a receber, desmarcado não volta, uma vez por dia, assistente não pede, banco sem a função não trava) · equipe 130/130 (novos: A receber Agora/Por mês, recebido no mês, nunca o valor do cliente, vista lembrada; duas "Bruna" diferenciadas) · app 289/289 (novos: PDF com 2 QR e mensagem com 2 Pix) · portal 92/92 · preços 36/36 · fichas 22/22 · busca e foto 26/26 · versão 6/6. O CI passa a rodar também `test_versao.py` e `test_baixas.py`.

## v2.38 (28/12/2026) · regra do sinal ativada; cliente com pets e busca pelo WhatsApp no orçamento
**Pedidos do Bruno (28/12, 00h43):** "tem um monte na aba de vencidos, por quê? Eu te falei que não tenho ninguém inadimplente"; no orçamento, ao digitar o nome da cliente, mostrar o nome do cachorro para conferir; poder pesquisar pelo WhatsApp do tutor; e acessar o WhatsApp do computador para preencher nome e foto dos pets.

**Vencidos:** a migração `20261228030000_petlar_baixa_automatica.sql` estava parada esperando autorização. Com o pedido do Bruno, foi aplicada (versão no banco `petlar_baixa_automatica`). Ao abrir o painel com o acesso dele, a função `baixa_entregas()` deu baixa em **15 parcelas (R$ 4.890)**: 9 sinais e 6 restantes de serviços já entregues. Agora: **0 vencidos**; em aberto só 4 restantes que ainda vão ser pagos na entrega (R$ 1.515: Evelyn, Joice, Gabriela, Ringo). Recebido em dezembro: R$ 7.175.

**Orçamento:**
| Antes | Agora |
|---|---|
| Sugestão do cliente: nome, telefone e cidade | Também os **pets** do cliente ("cão sem nome" quando falta o nome), para conferir se é a mesma pessoa |
| Buscar só pelo nome | Campo **WhatsApp** também busca: com 4 dígitos ou mais num orçamento sem cliente, aparece "Cliente com este WhatsApp"; tocar liga o cliente e traz os pets |

A busca usa a mesma função do banco (`busca_ids`), que já comparava os dígitos do telefone e o nome dos pets.

**Testes:** app 293/293 (novos: sugestão com o pet, busca pelo WhatsApp, tocar preenche nome e pet, sem rolagem lateral) · equipe 130/130 · portal 92/92 · baixas 13/13 · fichas 22/22.

## Dados · 28/12/2026 · fichas dos pets preenchidas a partir do WhatsApp
**Pedido do Bruno (28/12, 10h39):** "buscar o tutor pelo telefone, abrir o pet dele e preencher com as informações que tiverem no WhatsApp: nome, raça, idade, porte (pequeno para lulu, spitz alemão e afins; grande para golden, pastor e acima), cidade do tutor e, nas observações, cuidados especiais ou algo diferente". Sem mudança de código: só dados no banco.

**Como foi feito:** WhatsApp Web da Pet Lar no Chrome, um cliente por vez, buscando pelos últimos 8 dígitos no formato antigo ("9911-4775"). Só leitura: nenhuma mensagem enviada. Conversa com mensagem não lida foi marcada como **não lida de novo** depois (Valdir, Iris, Luciara, Roxane, Jacquêline). A conversa pessoal do Bruno ("bruno", Neeko) não foi aberta. Mag (9166-1172) não aparece no WhatsApp.

**Regras ao gravar:** nome, raça e idade só onde estavam vazios (exceto erro claro: "Rotwailer", "Ihasa", "Shitzu", "Sptiz", "2/5 meses", "Milke" → "Mike"); observações sempre **acrescentadas** ao que já existia, sem apagar; idade com o mês de referência ("5 anos (dez/2026)"); cada informação no campo certo (comportamento, alimentação, medicação, limitações, observações, "passeia"). Endereço/bairro só onde estavam vazios.

| Resultado | Quantidade |
|---|---|
| Clientes lidos | 105 conversas (89 com alguma informação nova) |
| Pets com a ficha atualizada | 109 de 158 |
| Nomes novos | 15 (Meg, Nina, Madona, Chase, Max, Negão, Lili, Atena, Amélia ×2, Paçoca, Ozzy, Marofinha, Manu, Zé) · pets sem nome: 61 → 51 |
| Raça | 15 preenchidas + 41 corrigidas/padronizadas · sem raça: 68 → 53 |
| Idade | 11 · sem idade: 82 → 74 |
| Porte pela regra | 9: Atena (Rottweiler) e golden da Iris → G; Mari (11 kg), border collies do Lucas e o Marley, Chow Chow Luna, Ringo (buldogue inglês) e Maçã (17 kg) → M |
| Espécie | Miyagi Nelson era gato (estava como cão) |
| Comportamento / alimentação / medicação / limitações | 49 / 14 / 5 / 6 |
| Tutores | 40 atualizados: 12 cidades (Itajaí, Camboriú, Itapema, Navegantes), 15 bairros, 12 endereços e observações (indicação, pets não cadastrados, quem leva e busca) |

**Para o Bruno conferir:** Luciara e Beti têm um 2º pet sem nome que parece repetido; Patrícia: no WhatsApp o contato é "Pepi" e no painel "Pebi"; Mari: o WhatsApp do cadastro (+54) era provisório, o oficial é (47) 98431-1471 (anotado nas observações do tutor, o campo não foi trocado); pets citados que não estão cadastrados: Belinha (Nelça), Brownie (Beta), Batman (Christiane), Chloe (Rafaela — a Larissa disse à cliente que a proposta aceita só 4 pets).

**Fotos:** ainda não. Os clientes mandaram foto de vários pets sem foto no painel (Chloé, Hazel, Frappé, Sky e Luna, Fiona e Kiara, Catarina, Marley, Pablo Emilio, Marquinhos, Ozzy e Marofinha, Meg e Nina, os 3 da Luana), e a Larissa tem fotos próprias de outros (Ringo). Para enviar, o painel precisa estar com login no Chrome do computador; o pedido de login ficou sem resposta.

## v2.39 (28/12/2026) · pet adicional com valor combinado, adicional por pet, ilustração por espécie e fotos dos pets
**Pedidos do Bruno (28/12, 11h52):**
1. Com pet adicional (passeio, hospedagem e visita), o adicional de valor tem de valer para os 2 pets e o valor tem de aparecer certo na proposta; ter um campo para trabalhar o valor do pet adicional. Exemplo: 2 gatos nas visitas, o 2º gato saía por R$ 15.
2. Sem foto, a imagem do pet deve seguir a espécie (hoje fica sempre o cachorro); testar todos os campos da proposta.
3. Colocar as fotos do WhatsApp pelo login dele, escolhendo a mais nítida e centralizando no rosto do pet.
4. "Ainda ficaram tantos pets sem nome e sem raça?"

**1 · Pet adicional e adicionais.** Como era: o adicional "R$ por dia/visita" contava **uma vez por dia**, não por pet; o 2º pet seguia só a tabela (60% ou R$ 15).
| Antes | Agora |
|---|---|
| R$ 20 por dia com 2 cães, 3 diárias = + R$ 60 | **Para cada pet** (padrão dos adicionais novos): + R$ 120 · **Só um pet**: + R$ 60 · **Uma vez só**: + R$ 60 |
| % sobre o serviço (todos os pets) | Igual, ou **só sobre um pet** (pela parte dele no valor) |
| 2º gato nas visitas sempre R$ 15; 2º cão na hospedagem sempre 60% | Campo **Pet adicional** no passo 4, um por pet a mais, com o valor da tabela ao lado. Vazio = tabela; 0 = não cobra |
| Vários pets a mais numa linha só | Cada pet adicional na sua linha (dá para ver o valor de cada um) |
| Adicional escondido espalhado em todos os itens | Escondido e de um pet só: entra **na linha desse pet** |
- Propostas antigas não mudam de valor: adicional em R$ sem a escolha fica como "uma vez só"; em % continua sobre tudo.
- Cada opção (proposta com 2 opções) tem o seu valor de pet adicional.
- **Correção encontrada no teste:** ao reabrir uma proposta, os pets ganhavam um id novo, então "este pet fora da opção 2" (C-05) e o novo "só este pet" se perdiam. Agora o id é mantido.
- **Correção encontrada no teste:** com **valor combinado** visível, as linhas do PDF somavam até R$ 2,50 a menos que o total (o arredondamento de R$ 5 ficava de fora). A linha "Ajuste combinado / Condição especial" agora fecha a conta.

**2 · Ilustração por espécie.** Novas ilustrações de **gato** e de **exótico** (`U.petAv`), no mesmo traço do cachorro. Valem no editor e no PDF da proposta, no cartão do WhatsApp, na ficha do pet, em Pets, Fichas, Completar, Tutor, Serviço, Agenda e Hoje.

**Teste novo `tests/test_proposta_campos.py` (49 verificações):** 18 contas (cada tipo de adicional × para quem, pet adicional combinado em visitas, pacote, estendida e hospedagem, valor 0, vazio, adicional antigo); PDF (nome do pet no adicional, escondido só na linha do pet, sem "60%" quando combinado); campo na tela (aparece com 2 pets, some no banho e com 1 pet, digitar não perde o foco, apagar volta à tabela, remover o pet devolve o adicional para todos); ilustração cão/gato/exótico no editor e no PDF; **120 combinações** de serviço × cidade (BC, Itajaí, outra, sem deslocamento) × desconto/valor combinado/adicionais com total > 0, PDF igual à conta e linhas somando o total; salvar e reabrir mantendo valores e ids; celular sem rolagem lateral.

**3 · Fotos.** Pelo login do Bruno no Chrome, pelo próprio painel (ficha do pet › Adicionar foto › Enquadrar), não direto no banco: assim a foto passa pelo mesmo recorte quadrado e pela mesma pasta do app. Para cada pet: todas as fotos da conversa lado a lado, escolha da mais nítida com o rosto visível, recorte centrado no rosto. **13 fotos**: Chloé, Hazel, Frappé, Kiara, Catarina, Marley, Pablo Emilio, Marquinhos, Marofinha, Ozzy, Madona, Chase e Ringo. Ficaram de fora: as gatas Sky e Luna do Gabriel (não dá para saber qual é qual), os 2 cães da Natalie (sem nome no cadastro), Fiona (só vídeo), Meg e Nina (só de costas), comprovantes, papagaio e fotos que não estão no WhatsApp Web (Márcio).

**4 · Sem nome e sem raça (28/12):** 52 sem nome em 161 pets, e **50 deles são de orçamentos que não fecharam** (o cliente pediu preço e não disse o nome). Só 2 têm serviço aceito: o gato da Ana Paula e a buldogue francesa da Gabriela. Sem raça: 56, dos quais 28 são gatos (normalmente sem raça definida).
