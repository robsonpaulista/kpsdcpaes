# KPS DC Pães · Factory OS

Documento único com o conceito do produto e o detalhe das funções disponíveis hoje. Serve para apresentar o sistema a cliente, operação ou equipe interna.

| | |
|---|---|
| **Nome** | KPS DC Pães · Factory OS |
| **O que é** | Sistema operacional da fábrica — conecta planejamento, execução, qualidade, equipamentos e rastreabilidade |
| **O que não é** | Dashboard administrativo genérico nem ERP |
| **Tecnologia** | Next.js, Firebase Authentication, Firestore, deploy em Vercel |
| **Fontes de verdade** | Ordem de Produção vem do sistema gestor · execução industrial fica no Factory OS |

---

## 1. Conceito do produto

O Factory OS acompanha cada produto **da Ordem de Produção até a embalagem**, registrando tempos, operadores, equipamentos, perdas e eventos de qualidade por lote.

A pergunta que o sistema responde o tempo todo:

> O que está acontecendo, o que vem a seguir e onde é preciso agir.

### Três experiências no mesmo produto

| Experiência | Quem usa | Objetivo | Dispositivo |
|-------------|----------|----------|-------------|
| **Cockpit** | PCP, gestores, supervisores, qualidade, administração | Entender, decidir, priorizar e agir | Desktop / tablet |
| **Floor (chão de fábrica)** | Operadores | Executar a próxima ação com o mínimo de cliques | Tablet / mobile |
| **Display** | Produção / TV | Ver o fluxo ao vivo sem operar o sistema | TV / painel grande |

### Princípios

1. Chão de fábrica e gestão são experiências diferentes: no chão a prioridade é a ação; na gestão é o contexto.
2. O estado do lote comanda a interface: o operador não “navega o processo”, o sistema conduz.
3. Regras operacionais (tempos, estações, catálogos) não são inventadas pelo software — vêm da validação com a fábrica.
4. Na liberação da OP, a rota de tempos é copiada para o lote (snapshot). Mudanças posteriores não alteram lotes já liberados.
5. Permissão real: o que aparece na tela e o que o banco permite escrever estão alinhados por papel.

---

## 2. Glossário operacional

| Termo | Significado |
|-------|-------------|
| **OP (Ordem de Produção)** | Planejamento vindo do sistema gestor: produto, quantidade, data, número externo. |
| **Lote** | Unidade de execução e rastreio no chão. Uma OP liberada gera pelo menos um lote. |
| **Etapa (step run)** | O lote em uma estação específica (ex.: fermentação). Estados: aguardando / pronto / em andamento / concluída / bloqueada. |
| **Rota de processo** | Sequência de etapas + tempo padrão + tolerância de atraso. |
| **Estação** | Contexto do tablet no Floor (ex.: Câmara 01 = fermentação). Define qual etapa aquele dispositivo executa. |
| **Equipamento** | Recurso físico apontável na etapa (amassadeira, forno, etc.). Parado ou em manutenção sai da fila do Floor. |
| **Parada** | Intervalo em que o equipamento não está disponível, com categoria, motivo, início, fim e duração. |
| **Manutenção** | Serviço planejado ou corretivo (calendário + histórico). Iniciar manutenção coloca o equipamento em MANUTENÇÃO. |
| **Ocorrência** | Evento de qualidade. Pode ou não bloquear o lote. |
| **Snapshot** | Cópia da rota de tempos gravada no lote no momento da liberação. |

Não é possível pular etapa no chão: o lote só avança na ordem da rota.

---

## 3. Fluxo industrial ponta a ponta

```
Sistema gestor cria a OP
        ↓
Factory OS importa a OP
        ↓
Produto mapeado (código externo → produto interno)
        ↓
PCP / Supervisor libera a OP
        ↓
Sistema cria o lote + copia a rota de tempos + abre a 1ª etapa (READY)
        ↓
Amassamento → Modelagem → Embandejamento
        ↓
Fermentação → Forneamento → Resfriamento → Embalagem
        ↓
Lote concluído (histórico completo para rastreabilidade)
```

### Etapas padrão da rota V1

| # | Etapa | Tempo padrão (exemplo) | Tolerância (exemplo) |
|---|-------|------------------------|----------------------|
| 1 | Amassamento | 12 min | 2 min |
| 2 | Modelagem | 20 min | 5 min |
| 3 | Embandejamento | 15 min | 5 min |
| 4 | Fermentação | 300 min | 15 min |
| 5 | Forneamento | 14 min | 2 min |
| 6 | Resfriamento | 60 min | 10 min |
| 7 | Embalagem | 40 min | 10 min |

Esses tempos são o fallback do sistema. Em operação, o padrão da fábrica é configurado em **Configurações › Estações**, e cada produto pode ter tempos próprios.

### Como o tempo padrão é escolhido na liberação

1. Se o produto tem rota própria salva → usa a do produto.
2. Senão, usa os tempos salvos em Estações (padrão da fábrica).
3. Senão, usa o default da tabela acima.

Depois de liberado, o lote guarda a cópia. Floor, Display e Kanban usam essa cópia para timers e status (no prazo / atenção / atrasado).

**Trava dura de tempo mínimo hoje:** apenas **resfriamento** impede concluir antes do tempo mínimo. Nas demais etapas o atraso é sinalizado, mas a conclusão não é bloqueada por tempo.

---

## 4. Papéis e o que cada um pode fazer

Todo usuário autenticado tem um perfil com um papel. Esconder botão não basta: as regras do Firestore também validam a permissão.

| Papel | Resumo |
|-------|--------|
| **Admin** | Acesso total: operação, catálogo, equipamentos, qualidade, sync, usuários e auditoria de acesso. |
| **Gestor** | Operação completa (Floor, liberar OP, qualidade, equipamentos, catálogo, motivos de perda). Não gerencia usuários. |
| **Supervisor** | Ver módulos, executar Floor, liberar OP e gerir qualidade. |
| **PCP** | Ver Cockpit/PCP/rastreabilidade/configurações, liberar OP e gerir catálogo/mapeamentos. |
| **Qualidade** | Ver Cockpit/qualidade/rastreabilidade e gerir ocorrências (bloquear/liberar lote). |
| **Operador** | Ver Cockpit e executar no Floor. |
| **Somente leitura** | Ver Cockpit, PCP, qualidade, rastreabilidade e configurações — sem gravar operação. |

### Capacidades do sistema

- Ver Cockpit, PCP, Qualidade, Rastreabilidade, Configurações
- Executar chão de fábrica
- Liberar OP
- Gerir qualidade / liberar lote
- Gerir equipamentos
- Gerir motivos de perda
- Gerir produtos / mapeamentos
- Sincronizar integração
- Gerir usuários / papéis

---

## 5. Login e acesso

- Entrada por e-mail e senha (Firebase Authentication).
- No primeiro acesso, o sistema cria o perfil do usuário (papel padrão de leitura, salvo regras de bootstrap de admin).
- Um Admin atribui o papel definitivo em Configurações › Usuários.
- Há auditoria de quem acessou o quê (detalhe na seção 15).

---

## 6. Visão Geral (Cockpit home)

**Rota:** `/app/cockpit`

Painel do dia para gestão. Funções:

- KPIs do dia (produção, aderência programado × realizado, eficiência, perdas do dia).
- Lista de decisões / “atenção agora” (o que exige ação).
- Status resumido de equipamentos.
- Visão do fluxo ao vivo por etapa.
- Atalhos para Produção, Equipamentos, Qualidade etc.

Objetivo: em poucos segundos saber se o dia está sob controle e onde intervir.

---

## 7. Produção

**Rota base:** `/app/cockpit/production`

Subnavegação com cinco áreas.

### 7.1 Visão Geral de Produção

Análise histórica/periódica (não só o dia).

**Seleção de período:** hoje, 7 dias, 30 dias ou intervalo livre (de/até).

**Cards de KPI:**

- Produção (unidades realizadas) — detalhe: lotes finalizados
- Programado × realizado — detalhe: X de Y programadas / percentual de aderência
- Eficiência global (etapas no prazo)
- Rendimento (saída − perda) — detalhe: perdas em unidades e valor estimado (R$)
- Tempo médio de lote
- Tempo médio de OP

**Gráficos:**

- Produção e perdas por data (linha, largura total da seção)
- Perdas por etapa (todas as etapas)
- Produção por produto (barras)
- Tempo médio por etapa (colunas)
- Produção por turno: manhã (&lt; 12:00) e tarde (donut)

### 7.2 Ao vivo (Kanban)

Quadro por etapa com os lotes em curso.

- Colunas: Amassamento, Modelagem, Embandejamento, Fermentação, Forno, Resfriamento, Embalagem.
- Em cada card: código do lote, produto (com foto quando houver), quantidade, timer e status de prazo.
- Informação permanece dentro do card (sem estourar layout).

### 7.3 Ordens

Lista de OPs com filtros compartilhados:

- Período (de / até)
- Produto
- Busca por lote
- Busca por número de OP

Detalhe da OP: dados de planejamento, status de integração e de produção, lotes vinculados.

### 7.4 Lotes

Lista de lotes com os mesmos filtros.

Detalhe do lote:

- Status atual e etapa atual
- Timeline de etapas (início, fim, duração, equipamento, operador)
- Quantidades e perdas
- Rota de tempos congelada na liberação
- Link para rastreabilidade / qualidade quando houver ocorrência

### 7.5 Histórico

Produção concluída no período filtrado — base para análise e auditoria operacional.

---

## 8. PCP / Programação

**Rota:** `/app/pcp`

Funções:

- Visualizar OPs importadas do sistema gestor (em desenvolvimento usa fonte mock).
- Identificar OPs pendentes de validação (produto ainda não mapeado).
- Mapear código externo → produto interno do catálogo.
- **Liberar OP:** se o produto estiver mapeado, o sistema cria o lote, grava o snapshot da rota e abre a primeira etapa como READY para o Floor.
- Se a OP já tiver lote, a liberação só ajusta o status da OP (não duplica lote).

Sem liberação, o lote não existe no chão.

---

## 9. Produtos

**Rota:** `/app/products`

Catálogo de SKUs DC Pães.

### Lista

Busca e abertura do detalhe por produto.

### Detalhe — abas

| Aba | Conteúdo |
|-----|----------|
| **Geral** | Código, nome, peso nominal, unidade, código ERP, mapeamentos ativos, se usa rota própria ou padrão da fábrica |
| **Ficha técnica** | Espaço reservado para receita oficial (não inventada pelo sistema) |
| **Processo / Tempos** | Edição da rota: tempo padrão e tolerância por etapa. Salvar grava no produto. Novos lotes liberados usam esses tempos. |
| **Histórico** | Lotes ativos daquele produto |

Imagem do produto aparece no Floor, Display e Kanban quando cadastrada.

---

## 10. Chão de fábrica (Floor)

**Rota:** `/app/floor`

Interface touch-first para o tablet da estação.

### Configuração do dispositivo

1. Operador/Admin associa o tablet a uma **estação** (ex.: Forno 01).
2. A estação define a etapa que aquele tablet executa.
3. Há opção de trocar estação (com confirmação).

### Fluxo do operador

1. Identifica o lote (leitura de QR / código).
2. Sistema valida se o lote está na etapa correta daquela estação (não permite pular).
3. **Iniciar etapa:** escolhe equipamento disponível (não mostra parado / manutenção / indisponível).
4. Timer e status de prazo passam a correr com base no snapshot do lote.
5. Pode apontar **perdas** com motivo do catálogo.
6. Pode abrir **ocorrência** de qualidade (com ou sem bloqueio).
7. **Concluir etapa:** grava fim, libera equipamento (se estava OPERATING) e abre a próxima etapa READY.
8. No **resfriamento**, só conclui depois do tempo mínimo.

### Rodapé

Campo de nome do operador (quem está apontando naquele tablet).

### Regras importantes

- Equipamento em uso (OPERATING) não pode ser parado pela manutenção até a etapa ser finalizada.
- Equipamento parado ou em manutenção não entra na lista de escolha do Floor.
- Lote bloqueado por qualidade não avança.

---

## 11. Display de produção

Painel para TV / monitor no chão ou sala de produção.

- Cards por etapa com lotes ao vivo.
- Timer e status visual de prazo.
- Logo oficial no header.
- Layout pensado para não estourar informação fora do card.
- Sem strip agregada de contagem por etapa no header (informação concentrada nos cards).

---

## 12. Qualidade

**Rota base:** `/app/quality`

### 12.1 Ocorrências

- Lista de incidentes com filtros iguais aos de Produção (período, produto, lote, OP).
- Cadastro de ocorrência: descrição, lote relacionado, se bloqueia ou não.
- **Sem bloqueio:** “Marcar resolvida” exige texto obrigatório da solução; o texto é salvo no banco.
- **Com bloqueio:** o lote fica BLOCKED; não avança no Floor.
- **Liberar lote bloqueado:** ação de qualidade que libera o lote e resolve as ocorrências bloqueantes abertas.

### 12.2 Perdas

Consolida perdas apontadas no Floor: quantidade, motivo, etapa, período — base para o KPI de rendimento e gráficos de “onde se perde mais”.

### 12.3 Retrabalho

Guia para acompanhar lotes / itens em retrabalho (evolução conforme regra oficial da operação).

### 12.4 Reprovações

Guia para acompanhar reprovações de qualidade (evolução conforme regra oficial).

---

## 13. Equipamentos

**Rota base:** `/app/equipment`

Gestão operacional dos recursos físicos.

### 13.1 Painel

- Lista de equipamentos ativos com status: DISPONÍVEL, OPERANDO, AGUARDANDO, PARADO, MANUTENÇÃO, INDISPONÍVEL.
- Filtros: todos / operando / parados / disponíveis.
- Contadores: operando, parados, disponíveis.
- Se estiver em uso: mostra lote, produto, etapa e timer.
- **Registrar parada:** exige categoria (falha mecânica, falha elétrica, manutenção corretiva/preventiva, limpeza, setup, falta de insumo, falta de operador, energia/gás/água, outro) + motivo opcional. Abre registro no histórico e tira o equipamento da fila do Floor.
- **Liberar:** encerra a parada no histórico (com duração) e volta o status para DISPONÍVEL. Não se aplica se houver manutenção em andamento — nesse caso a liberação é pela conclusão da manutenção.
- Mostra próxima manutenção agendada ou “Manutenção atrasada”.

### 13.2 Indicadores

Período selecionável (hoje, 7, 30, 90 dias ou intervalo livre).

**KPIs:**

- Disponibilidade (% do tempo possível menos tempo parado; base 24 h/dia × equipamentos ativos)
- Tempo parado no período
- Tempo médio de reparo (MTTR) — média das paradas encerradas
- Preventivas no prazo (% das preventivas previstas até hoje que foram concluídas no dia planejado ou antes)
- Manutenções concluídas + custo registrado
- Quantidade de manutenções atrasadas agora / em execução / próximos 7 dias

**Gráficos:**

- Tempo parado por dia (linha)
- Tempo parado por categoria (barras)
- Tempo parado por equipamento (barras)
- Manutenções concluídas por tipo (donut)
- Maiores paradas do período (lista)

### 13.3 Manutenções

**Calendário mensal**

- Navegação mês a mês / “Hoje”.
- Chips por dia: agendada, em execução, atrasada, concluída (cores distintas).
- Clique no dia (+): agenda naquela data.
- Clique no chip: abre o detalhe.

**Lista e histórico**

Grupos: atrasadas · em execução · próximas · histórico (concluídas/canceladas).

**Agendar manutenção**

Campos: equipamento, tipo (preventiva / corretiva / inspeção / limpeza técnica), prioridade (baixa / média / alta / crítica), título, data, hora, duração estimada, responsável, prestador externo, descrição/checklist, repetição (semanal, quinzenal, mensal, bimestral, trimestral, semestral, anual ou a cada N dias).

**Abrir corretiva agora**

Cria corretiva para hoje e já inicia: equipamento vai para MANUTENÇÃO imediatamente.

**Ações no detalhe**

| Ação | Efeito |
|------|--------|
| **Iniciar** | Status da manutenção → em execução; equipamento → MANUTENÇÃO; abre/vincula parada no histórico; some da fila do Floor. |
| **Concluir** | Exige descrição do serviço realizado; opcional: peças e custo. Encerra parada, libera equipamento. Se houver recorrência, agenda a próxima automaticamente. |
| **Registrar como concluída** (sem iniciar) | Para inspeções feitas com o equipamento em operação — não gera parada. |
| **Editar** | Só enquanto estiver agendada. |
| **Cancelar** | Exige motivo; só enquanto estiver agendada. |

### 13.4 Paradas

- Filtros: período, equipamento, categoria.
- KPIs: quantidade de paradas, tempo parado, MTTR, quantas em aberto agora.
- Lista com início/fim, duração, motivo, solução, vínculo com manutenção se houver.
- **Encerrar e liberar** (parada aberta sem manutenção ativa).
- **Reclassificar** categoria, motivo e solução.
- **Registrar parada retroativa:** início e fim no passado, para eventos que ocorreram fora do sistema. Não muda o status atual. Recusa intervalo sobreposto a outra parada do mesmo equipamento.

### 13.5 Detalhe de um equipamento

**Rota:** `/app/equipment/{id}`

Abas:

- **Geral:** status agora, lote em uso, ações de parar/liberar, atalhos para corretiva/agendar, capacidade e informações gerais.
- **Manutenções:** lista e formulário daquele equipamento.
- **Paradas:** histórico daquele equipamento.

Cards de resumo: disponibilidade 30 dias, tempo parado 30 dias, MTTR 30 dias, próxima manutenção.

### 13.6 Cadastro (Configurações › Equipamentos)

Não é a visão operacional — é o cadastro mestre.

- Semear catálogo V1 (AM01, FO01 etc.).
- Novo equipamento / editar.
- Campos: código, nome, tipo, estação, etapas aplicáveis, ativo.
- Capacidade (valor + unidade: kg/ciclo, kg/h, un/ciclo, un/h, bandejas, carrinhos) e potência (kW).
- Informações gerais: fabricante, modelo, nº de série, data de instalação, localização, observações.
- Link para a gestão operacional (paradas e manutenções).

Tipos de equipamento: amassadeira, modeladora, bancada de embandejamento, câmara, forno, resfriamento, linha de embalagem, outro.

---

## 14. Rastreabilidade

**Rota:** `/app/traceability`

- Busca de lote por código.
- Timeline completa: etapas, horários, equipamentos, operadores, eventos.
- Snapshot da rota congelada na liberação.
- Vínculos com ocorrências e perdas.
- Painel de auditoria do lote (checagens de completude do histórico).

Objetivo: responder “o que aconteceu com este lote?” sem montar planilha.

---

## 15. Relatórios

**Rota:** `/app/reports`

Área de consolidados e saídas gerenciais da produção (visão de relatórios do app). Complementa a Visão Geral de Produção e a rastreabilidade quando a gestão precisa de um recorte formal.

---

## 16. Configurações

**Rota:** `/app/settings`

### 16.1 Estações

- Lista das estações do Floor (Amassadeira, Modelagem, Embandejamento, Câmara, Forno, Resfriamento, Embalagem) e a etapa de cada uma.
- **Tempo por etapa:** tempo padrão (min) e tolerância (min), editáveis.
- Mostra equipamentos vinculados à etapa (com capacidade, se cadastrada).
- Salvar / descartar / restaurar padrão do sistema.
- Esses tempos são o padrão da fábrica usados na liberação quando o produto não tem rota própria.

### 16.2 Equipamentos (cadastro)

Ver seção 13.6.

### 16.3 Motivos de perda

Catálogo configurável dos motivos usados no apontamento do Floor (por etapa aplicável). Sem motivos inventados na operação: o operador escolhe do catálogo.

### 16.4 Papéis

Matriz de permissões por papel (o que cada papel pode ver e fazer). Espelhada nas regras do Firestore.

### 16.5 Usuários

Lista de perfis (`factory_users`). Admin atribui papel e ativa/desativa acesso.

### 16.6 Auditoria de acesso

Somente Admin (capacidade de gerir usuários).

Registra automaticamente, para cada usuário autenticado:

| Evento | Significado |
|--------|-------------|
| Abriu o sistema | Nova sessão no navegador |
| Abriu tela | Navegou para uma rota do app |
| Trocou de aba/janela | Aba ficou oculta ou janela minimizada |
| Tecla PrintScreen | Tecla de print pressionada (quando o navegador reporta) |
| Tentou imprimir | Ctrl/Cmd+P — bloqueado e registrado |
| Tentou salvar página | Ctrl/Cmd+S — bloqueado e registrado |
| Tentou copiar | Copiar/recortar fora de campos de edição — bloqueado e registrado |
| Clique direito | Menu de contexto — bloqueado e registrado |

A tela lista os últimos 500 eventos, com filtros por e-mail, tipo de ação e “só eventos sensíveis”.

**Limite importante:** print feito com câmera de outro aparelho ou com a captura nativa do sistema operacional (ex.: atalhos do Mac/Windows) **não** é detectável pelo navegador. A auditoria rastreia uso e tentativas dentro do app; não impede vazamento físico da tela.

### 16.7 Integração (desenvolvimento)

Ferramentas de sync mock, estado da integração e apoio a testes de OP.

### 16.8 QA · Cenários MVP

Checklist de roteiro ponta a ponta e casos de borda antes de demonstração / go-live.

---

## 17. Qualidade × produção × equipamentos (como se conectam)

```
OP liberada → Lote criado
      ↓
Floor executa etapas (aponta equipamento, perdas, operador)
      ↓
Se houver problema → Ocorrência (pode bloquear o lote)
      ↓
Equipamento pode ser parado ou entrar em manutenção
      ↓
Parado/manutenção → some da fila do Floor
      ↓
Lote concluído → aparece em Histórico, Rastreabilidade e indicadores
```

- Perdas do Floor alimentam Qualidade › Perdas e a Visão Geral de Produção (rendimento).
- Paradas e manutenções alimentam Indicadores de Equipamentos (disponibilidade, MTTR).
- Bloqueio de qualidade trava o avanço do lote até liberação explícita.

---

## 18. Dados persistidos (visão de negócio)

O sistema grava, entre outros:

- OPs importadas e status de produção
- Lotes e rota de tempos do lote
- Execuções de cada etapa (início, fim, equipamento, operador, perdas)
- Eventos operacionais (histórico append-only)
- Produtos e mapeamentos externos
- Equipamentos (cadastro + status)
- Histórico de paradas
- Agenda e histórico de manutenções
- Ocorrências de qualidade
- Motivos de perda
- Tempos padrão por etapa (configuração da fábrica)
- Perfis e papéis de usuários
- Log de auditoria de acesso
- Estado e runs de integração

Todas as coleções de negócio usam o prefixo `factory_` no Firestore, para isolamento no projeto Firebase.

---

## 19. Rotas principais do aplicativo

| Área | Caminho |
|------|---------|
| Login | `/` |
| Visão Geral | `/app/cockpit` |
| Produção | `/app/cockpit/production` |
| Produtos | `/app/products` |
| Equipamentos | `/app/equipment` |
| PCP | `/app/pcp` |
| Qualidade | `/app/quality` |
| Rastreabilidade | `/app/traceability` |
| Relatórios | `/app/reports` |
| Chão de fábrica | `/app/floor` |
| Configurações | `/app/settings` |

---

## 20. Resumo em uma página

O Factory OS da DC Pães é o sistema que:

1. **Recebe** a OP do gestor e libera a produção.
2. **Executa** no chão por estação/tablet, etapa a etapa, com QR, equipamentos e timers.
3. **Mostra** o fluxo ao vivo no Kanban e no Display.
4. **Mede** produção, perdas, eficiência e tempos por período.
5. **Controla** qualidade (ocorrências, bloqueio e liberação de lote).
6. **Gerencia** equipamentos (paradas, manutenções, calendário e indicadores).
7. **Rastreia** qualquer lote do início ao fim.
8. **Configura** estações, tempos, catálogos, usuários e audita acessos.
