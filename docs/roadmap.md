# Roteiro de desenvolvimento

O trabalho avança por etapas pequenas. Cada etapa deve ser revisada antes de começar a seguinte.

## Etapa 1 — Estrutura e documentação (concluída)

- Registrar arquitetura, limites e responsabilidades dos componentes.
- Planejar simulação, deduplicação, descadastro, elegibilidade, limites e proteção de dados.
- Não incluir banco, API ou telas.

## Etapa 2 — Base do backend (implementada)

- FastAPI com endpoints versionados para empresas e contatos.
- SQLite local, sessão por requisição e repositórios isolando o acesso a dados.
- Modelos de empresas, contatos e supressões; e-mail e domínio normalizados para impedir duplicidade.
- Bloqueios e descadastros persistidos; atualização comum não reativa contatos.
- Testes pytest e instruções de execução; sem prospecção automática, coleta externa, IA ou envio.

## Etapa 3 — Estrutura visual do frontend (implementada)

- Criar interface em HTML, CSS e JavaScript nativo.
- Criar navegação e estados vazios para as áreas planejadas, sem dados fictícios.
- Manter a integração com a API como etapa separada, aguardando autorização.

## Etapa 4 — Integração da interface com a API (implementada)

- Conectar empresas e contatos às listagens existentes e atualizar os indicadores que esses dados suportam.
- Tratar carregamento, vazio, erros e indisponibilidade da API.
- Documentar CORS limitado às origens locais do frontend.
- Planejar as APIs necessárias para pesquisas, métricas adicionais e histórico antes de conectar essas seções.

## Etapa 5 — Fluxos de prospecção e simulação

- Modelar pesquisas e critérios de elegibilidade.
- Criar fluxo em simulação sem contatos externos ou envio.
- Registrar progresso, bloqueios e resultados da simulação.

## Etapa 6 — Integrações e envio controlado

- Adicionar integrações somente após definir fontes e escopo permitido.
- Configurar credenciais fora do código e do banco.
- Exigir aprovação humana, aplicar descadastro e elegibilidade imediatamente antes do envio e impor limites no servidor.
- Manter histórico suficiente para explicar decisões e resultados.

## Etapa 7 — Preparação para hospedagem (futura)

- Avaliar PostgreSQL, autenticação, autorização, isolamento multiusuário e gestão de segredos.
- Preparar implantação, HTTPS, backups, monitoramento e políticas de retenção.
- Esta etapa requer uma decisão de produto e segurança própria; não será antecipada na versão local.

