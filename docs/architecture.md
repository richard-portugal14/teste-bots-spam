# Arquitetura proposta

## Objetivo e escopo

O Fashion Lead Hunter será uma aplicação web executada inicialmente no computador do usuário. O navegador acessará a aplicação por `localhost`. O serviço Python é responsável pela lógica e pela API; o frontend visual estático é servido separadamente nesta etapa.

O backend local inicial oferece persistência de empresas e contatos e uma API CRUD. Há agora uma interface visual que ainda não consome essa API. Pesquisa automática, inteligência artificial, geração de mensagens e envio de e-mails não estão implementados.

## Componentes

### Backend

Python com FastAPI. A aplicação será organizada em módulos de domínio, com responsabilidades separadas para pesquisas, empresas e contatos, elegibilidade, mensagens, execução, envio e histórico. Rotas HTTP, regras de negócio e persistência serão camadas distintas. Tarefas demoradas de execução deverão poder reportar estado e progresso sem bloquear as requisições do navegador.

### Frontend

HTML semântico, CSS modular e JavaScript nativo, sem frameworks. A interface inclui dashboard e seções visuais para pesquisas, empresas, contatos, mensagens, execuções e histórico. Nesta etapa não há integração com a API; áreas sem operações implementadas mostram estados vazios identificados.

### Persistência

SQLite para a instalação local inicial, acessado por repositórios isolados das regras de negócio. Isso permitirá avaliar PostgreSQL para hospedagem futura sem espalhar dependências de banco pelo sistema.

O backend implementado usa FastAPI, SQLAlchemy e schemas Pydantic. Rotas (`app/api`), validação (`app/schemas`), regras (`app/services`), repositórios (`app/repositories`) e persistência (`app/db`) são camadas separadas. Os modelos atuais são empresa, contato e supressão. A API está descrita em [api.md](api.md) e também gera OpenAPI.

## Estrutura de pastas prevista

```text
backend/
  app/
    api/                 rotas e esquemas HTTP
    core/                configuração e recursos compartilhados
    domain/              entidades e regras de negócio
    services/            orquestração dos casos de uso
    repositories/        acesso à persistência
    integrations/        provedores externos, inclusive e-mail
    workers/             execução de tarefas demoradas
frontend/
  pages/                 documentos HTML das telas
  assets/css/            estilos
  assets/js/             comportamento e chamadas à API
docs/                    arquitetura, decisões e roteiro
```

Os diretórios de implementação serão introduzidos nas etapas correspondentes. A estrutura acima é uma referência de organização, não um compromisso com todos os módulos antes de haver necessidade.

## Fluxo operacional planejado

1. Configurar uma pesquisa e seus critérios.
2. Coletar ou importar candidatos por integrações autorizadas, conforme escopo futuro.
3. Normalizar e deduplicar registros antes de apresentá-los.
4. Aplicar os critérios de elegibilidade e a lista de descadastro.
5. Preparar mensagens para revisão e aprovação humana.
6. Executar em simulação ou, após aprovação explícita, no modo real, respeitando limites.
7. Registrar resultados e respostas para consulta e auditoria.

## Controles que deverão orientar a implementação

### Modo de simulação

A simulação deverá percorrer validação, elegibilidade, deduplicação e composição das mensagens, mas não fará chamadas de envio nem contato com destinatários. Usará dados sintéticos ou um conjunto de teste claramente identificado. A interface e os registros deverão distinguir simulação de execução real; uma simulação não poderá ser interpretada como envio realizado.

### Duplicidade e descadastro

Deduplicar usando identificadores normalizados e disponíveis, como endereço de e-mail e domínio/empresa, com regras documentadas para conflitos e fusões. Preservar a origem e a trilha de alterações dos registros. Manter uma lista de supressão de descadastros consultada antes de cada envio; um novo resultado de pesquisa nunca deverá reativar automaticamente um contato descadastrado. Registrar quando e por qual canal o descadastro foi recebido, limitando os dados guardados ao necessário para impedir novos envios.

### Elegibilidade para prospecção

Definir critérios configuráveis e explicáveis por contato, incluindo: relação com o perfil da pesquisa; origem e data de obtenção; existência de base apropriada para o contato; endereço utilizável; ausência de descadastro, bloqueio ou duplicata; e exclusões definidas para a campanha. Contatos não elegíveis devem permanecer bloqueados com motivo visível, e mudanças nos critérios devem poder ser auditadas. A implementação deverá respeitar as regras aplicáveis à origem dos dados e às comunicações em cada contexto.

### Limites de envio

Configurar limites por execução e por período, além de intervalo entre mensagens. Aplicar limites no backend, validar antes de iniciar a execução e interromper com estado claro ao alcançar um teto ou ocorrer falha. Os limites devem ter valores conservadores configuráveis e não depender apenas de controles no navegador. O desenho futuro deve permitir limites por usuário/campanha quando houver autenticação multiusuário.

### Credenciais e dados sensíveis

Nunca incluir segredos no repositório, em logs, mensagens de erro ou respostas da API. Na instalação local, carregar credenciais de e-mail de variáveis de ambiente ou arquivo local ignorado pelo Git, restringindo o acesso ao arquivo. Exibir apenas estado/configuração mascarada, nunca o valor secreto. Minimizar os dados pessoais armazenados, controlar acesso, proteger cópias de segurança e definir retenção e descarte. Para hospedagem futura, usar um gerenciador de segredos e transporte cifrado; não presumir que a proteção local equivale a um ambiente multiusuário seguro.

## Evolução para hospedagem

Manter configuração por ambiente, contratos de API versionáveis, persistência substituível e serviços sem dependência de estado exclusivo do processo. Antes de hospedagem pública, planejar autenticação, autorização por usuário, isolamento de dados, HTTPS, gestão de segredos, migrações, backups, observabilidade, limites contra abuso e revisão de privacidade. Esses recursos não fazem parte da versão local inicial.

