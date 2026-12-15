def test_company_crud_and_domain_normalization(client):
    created = client.post("/api/v1/companies", json={"name": "  Marca Um  ", "domain": "HTTPS://WWW.MARCA.COM/path"})
    assert created.status_code == 201
    assert created.json()["name"] == "Marca Um"
    assert created.json()["domain"] == "marca.com"
    assert client.post("/api/v1/companies", json={"name": "Duplicada", "domain": "marca.com"}).status_code == 409
    assert client.get("/api/v1/companies").json()[0]["id"] == created.json()["id"]
    updated = client.patch(f"/api/v1/companies/{created.json()['id']}", json={"industry": "Moda"})
    assert updated.status_code == 200 and updated.json()["industry"] == "Moda"
    assert client.get(f"/api/v1/companies/{created.json()['id']}").status_code == 200


def test_company_validation_and_not_found(client):
    assert client.post("/api/v1/companies", json={"name": "  "}).status_code == 422
    assert client.get("/api/v1/companies/999").status_code == 404
    assert client.patch("/api/v1/companies/999", json={"name": "Existe?"}).status_code == 404


def test_contact_crud_and_email_deduplication(client, contact_payload):
    created = client.post("/api/v1/contacts", json=contact_payload)
    assert created.status_code == 201, created.text
    assert created.json()["email"] == "contato@exemplo.com.br"
    assert created.json()["status"] == "active"
    duplicate = client.post("/api/v1/contacts", json={**contact_payload, "email": " contato@EXEMPLO.com.br "})
    assert duplicate.status_code == 409
    assert len(client.get("/api/v1/contacts?status=active").json()) == 1
    assert client.get(f"/api/v1/contacts/{created.json()['id']}").status_code == 200
    updated = client.patch(f"/api/v1/contacts/{created.json()['id']}", json={"title": "Diretoria"})
    assert updated.status_code == 200 and updated.json()["title"] == "Diretoria"


def test_contact_input_validation_and_company_reference(client):
    bad_email = client.post("/api/v1/contacts", json={"company_id": 1, "name": "Pessoa", "email": "inválido"})
    assert bad_email.status_code == 422
    missing_company = client.post("/api/v1/contacts", json={"company_id": 999, "name": "Pessoa", "email": "pessoa@example.com"})
    assert missing_company.status_code == 404


def test_unsubscribe_is_persisted_and_contact_cannot_be_reactivated(client, contact_payload):
    created = client.post("/api/v1/contacts", json=contact_payload).json()
    response = client.post(f"/api/v1/contacts/{created['id']}/unsubscribe", json={"reason": "Solicitação recebida"})
    assert response.status_code == 200 and response.json()["status"] == "unsubscribed"
    patched = client.patch(f"/api/v1/contacts/{created['id']}", json={"status": "active", "name": "Alterado"})
    assert patched.status_code == 422
    assert client.get(f"/api/v1/contacts/{created['id']}").json()["status"] == "unsubscribed"
    assert client.patch(f"/api/v1/contacts/{created['id']}", json={"email": "novo@example.com"}).status_code == 200
    recreated = client.post("/api/v1/contacts", json=contact_payload)
    assert recreated.status_code == 201
    assert recreated.json()["status"] == "unsubscribed"
    assert recreated.json()["block_reason"] == "Solicitação recebida"
    assert client.get("/api/v1/contacts?status=active").json() == []
    assert len(client.get("/api/v1/contacts?status=unsubscribed").json()) == 2

    another = client.post("/api/v1/contacts", json={**contact_payload, "email": "outra@example.com"}).json()
    reassignment = client.patch(f"/api/v1/contacts/{another['id']}", json={"email": contact_payload["email"]})
    assert reassignment.status_code == 422


def test_blocked_contact_stays_out_of_active_list(client, contact_payload):
    created = client.post("/api/v1/contacts", json=contact_payload).json()
    blocked = client.post(f"/api/v1/contacts/{created['id']}/block", json={"reason": "Revisão manual"})
    assert blocked.status_code == 200 and blocked.json()["status"] == "blocked"
    assert client.get("/api/v1/contacts?status=active").json() == []
    assert client.post("/api/v1/contacts", json=contact_payload).status_code == 409


def test_health_and_openapi_are_available(client):
    assert client.get("/health").json() == {"status": "ok"}
    schema = client.get("/openapi.json").json()
    assert "/api/v1/contacts/{contact_id}/unsubscribe" in schema["paths"]


def test_cors_allows_the_local_frontend_origin(client):
    response = client.options(
        "/api/v1/companies",
        headers={
            "Origin": "http://localhost:8080",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == "http://localhost:8080"

    rejected = client.options(
        "/api/v1/companies",
        headers={
            "Origin": "http://localhost:9000",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert "access-control-allow-origin" not in rejected.headers


def test_openapi_contract_matches_frontend_get_endpoints(client):
    schema = client.get("/openapi.json").json()
    company_get = schema["paths"]["/api/v1/companies"]["get"]
    contact_get = schema["paths"]["/api/v1/contacts"]["get"]
    assert {parameter["name"] for parameter in company_get["parameters"]} == {"offset", "limit"}
    assert {parameter["name"] for parameter in contact_get["parameters"]} == {"offset", "limit", "status"}
