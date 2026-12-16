# API inicial

A documentação interativa OpenAPI é gerada pelo FastAPI em `/docs`; o schema fica em `/openapi.json`. Os endpoints de negócio usam o prefixo `/api/v1`. Listagens aceitam paginação com `offset` (padrão 0) e `limit` (padrão 100, máximo 500).

## Empresas

| Método e caminho | Uso | Respostas principais |
| --- | --- | --- |
| `POST /api/v1/companies` | Cadastra empresa (`name`, `domain`, `website`, `industry`, `notes`) | `201`, `409` domínio duplicado, `422` inválido |
| `GET /api/v1/companies` | Lista empresas | `200` |
| `GET /api/v1/companies/{company_id}` | Consulta empresa | `200`, `404` |
| `PATCH /api/v1/companies/{company_id}` | Atualiza campos enviados | `200`, `404`, `409`, `422` |
| `DELETE /api/v1/companies/{company_id}` | Exclui empresa sem contatos vinculados | `204`, `404`, `409` se houver contatos |

O domínio é normalizado (minúsculas, sem `www`, esquema ou caminho) e é único quando informado.

Os campos aceitos para empresa são `name`, `domain`, `website`, `industry` e `notes`. Cidade, estado e Instagram ainda não fazem parte do schema e não são enviados pelo formulário.

## Contatos

| Método e caminho | Uso | Respostas principais |
| --- | --- | --- |
| `POST /api/v1/contacts` | Cadastra contato (`company_id`, `name`, `email`, `title`) | `201`, `404` empresa ausente, `409` duplicado, `422` inválido |
| `GET /api/v1/contacts` | Lista; filtro opcional `status=active\|blocked\|unsubscribed` | `200` |
| `GET /api/v1/contacts/{contact_id}` | Consulta contato | `200`, `404` |
| `PATCH /api/v1/contacts/{contact_id}` | Atualiza empresa, nome, e-mail ou cargo | `200`, `404`, `409`, `422` |
| `POST /api/v1/contacts/{contact_id}/block` | Bloqueia; corpo opcional `{"reason":"..."}` | `200`, `404` |
| `POST /api/v1/contacts/{contact_id}/unsubscribe` | Registra descadastro; corpo opcional `{"reason":"..."}` | `200`, `404` |

E-mail é validado e normalizado; a unicidade global é reforçada no banco. Um endereço em supressão não pode ser atribuído por atualização. Se reaparecer em um novo cadastro, fica bloqueado ou descadastrado. `PATCH` não altera status e não há endpoint para limpar supressões. Uma futura seleção para prospecção deverá consultar supressões e selecionar somente contatos `active`.

## Sistema

| Método e caminho | Uso |
| --- | --- |
| `GET /health` | Verificação simples de disponibilidade |

Erros de validação seguem o formato padrão do FastAPI (`422`). A API não possui autenticação e deve permanecer local nesta etapa.

## Acesso pelo frontend local

O CORS permite os métodos GET, POST, PATCH e DELETE e os headers `Accept` e `Content-Type` das origens `http://localhost:8080` e `http://127.0.0.1:8080`. O cliente usa os endpoints documentados acima e as listagens `GET /api/v1/companies?offset=…&limit=…` e `GET /api/v1/contacts?offset=…&limit=…&status=…`. As duas listagens são paginadas; `status` é opcional e aceita `active`, `blocked` ou `unsubscribed`. O schema OpenAPI servido em `/openapi.json` é a referência gerada pelas rotas atuais.
