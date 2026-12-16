# Fashion Lead Hunter

Plataforma local para organizar empresas e contatos. O backend FastAPI e o SQLite dão suporte ao gerenciamento de empresas e contatos; o frontend permite gerenciar empresas e consultar empresas e contatos.

## Estado atual

O projeto concluiu a estrutura inicial, o backend/API local, a estrutura visual do frontend e a integração inicial entre ambos. Consulte [a arquitetura](docs/architecture.md), [o roteiro](docs/roadmap.md) e [a documentação da API](docs/api.md). Para executar frontend e backend juntos, siga [as instruções locais](frontend/README.md).

## Estrutura planejada

```text
backend/       serviço FastAPI, regras de negócio e acesso ao SQLite
frontend/      interface visual em HTML, CSS e JavaScript nativo
docs/          arquitetura, decisões e roteiro de desenvolvimento
```

O backend é executado localmente em `http://127.0.0.1:8000`; o frontend estático em `http://localhost:8080`. O navegador lê empresas e contatos do SQLite por meio da API.

## Princípios

- Aprovação humana antes de qualquer mensagem comercial real.
- Modo de simulação disponível para exercitar o fluxo sem contatar pessoas.
- Controles de elegibilidade, duplicidade, descadastro e limites de envio definidos antes da implementação do envio.
- Credenciais e dados sensíveis fora do código-fonte e do controle de versão.
- Módulos pequenos, documentação junto às decisões e testes nas etapas de implementação.

