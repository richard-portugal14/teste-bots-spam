# Fashion Lead Hunter

Plataforma local para organizar pesquisas de empresas e contatos. O backend FastAPI e a API inicial estão implementados; o frontend atual é uma estrutura visual em HTML, CSS e JavaScript, ainda sem integração com a API.

## Estado atual

O projeto concluiu a estrutura inicial, o backend/API local e a estrutura visual do frontend. Consulte [a arquitetura](docs/architecture.md), [o roteiro](docs/roadmap.md) e [a documentação da API](docs/api.md). Para visualizar o frontend, siga [as instruções locais](frontend/README.md).

## Estrutura planejada

```text
backend/       serviço FastAPI, regras de negócio e acesso ao SQLite
frontend/      interface visual em HTML, CSS e JavaScript nativo
docs/          arquitetura, decisões e roteiro de desenvolvimento
```

O backend é executado localmente em `http://127.0.0.1:8000`. O frontend pode ser visualizado por um servidor estático local; a integração entre ambos ainda não foi autorizada.

## Princípios

- Aprovação humana antes de qualquer mensagem comercial real.
- Modo de simulação disponível para exercitar o fluxo sem contatar pessoas.
- Controles de elegibilidade, duplicidade, descadastro e limites de envio definidos antes da implementação do envio.
- Credenciais e dados sensíveis fora do código-fonte e do controle de versão.
- Módulos pequenos, documentação junto às decisões e testes nas etapas de implementação.

