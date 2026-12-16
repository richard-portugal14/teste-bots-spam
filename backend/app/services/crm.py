"""Regras para empresas, contatos, deduplicação e supressão."""

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.domain.models import Company, Contact, ContactStatus, ContactSuppression, SuppressionType
from app.domain.normalization import normalize_domain, normalize_email
from app.repositories.repository import Repository


class NotFoundError(Exception):
    pass


class ConflictError(Exception):
    pass


class SuppressedContactError(Exception):
    pass


def _commit(session: Session) -> None:
    try:
        session.commit()
    except IntegrityError as exc:
        session.rollback()
        raise ConflictError("Registro duplicado ou conflito de integridade.") from exc


def create_company(session: Session, data: dict) -> Company:
    repo = Repository(session)
    domain = normalize_domain(data.get("domain"))
    if domain and repo.company_by_domain(domain):
        raise ConflictError("Já existe uma empresa com este domínio.")
    data["domain"] = domain
    company = Company(**data)
    repo.add_company(company)
    _commit(session)
    return company


def update_company(session: Session, company_id: int, data: dict) -> Company:
    repo = Repository(session)
    company = repo.company(company_id)
    if company is None:
        raise NotFoundError("Empresa não encontrada.")
    if "domain" in data:
        data["domain"] = normalize_domain(data["domain"])
        existing = repo.company_by_domain(data["domain"]) if data["domain"] else None
        if existing and existing.id != company_id:
            raise ConflictError("Já existe uma empresa com este domínio.")
    for key, value in data.items():
        setattr(company, key, value)
    _commit(session)
    return company


def delete_company(session: Session, company_id: int) -> None:
    repo = Repository(session)
    company = repo.company(company_id)
    if company is None:
        raise NotFoundError("Empresa não encontrada.")
    if repo.company_has_contacts(company_id):
        raise ConflictError("Não é possível excluir uma empresa que possui contatos cadastrados.")
    repo.delete_company(company)
    _commit(session)


def create_contact(session: Session, data: dict) -> Contact:
    repo = Repository(session)
    if repo.company(data["company_id"]) is None:
        raise NotFoundError("Empresa não encontrada.")
    email = normalize_email(data["email"])
    if repo.contact_by_email(email):
        raise ConflictError("Já existe um contato com este e-mail.")
    suppression = repo.suppression(email)
    status = ContactStatus.ACTIVE
    reason = None
    if suppression:
        status = ContactStatus.UNSUBSCRIBED if suppression.type == SuppressionType.UNSUBSCRIBE else ContactStatus.BLOCKED
        reason = suppression.reason or "Contato presente na lista de supressão."
    data["email"] = email
    contact = Contact(**data, normalized_email=email, status=status, block_reason=reason)
    repo.add_contact(contact)
    _commit(session)
    return repo.contact(contact.id) or contact


def update_contact(session: Session, contact_id: int, data: dict) -> Contact:
    repo = Repository(session)
    contact = repo.contact(contact_id)
    if contact is None:
        raise NotFoundError("Contato não encontrado.")
    if "company_id" in data and repo.company(data["company_id"]) is None:
        raise NotFoundError("Empresa não encontrada.")
    if "email" in data:
        normalized = normalize_email(data["email"])
        duplicate = repo.contact_by_email(normalized)
        if duplicate and duplicate.id != contact_id:
            raise ConflictError("Já existe um contato com este e-mail.")
        suppression = repo.suppression(normalized)
        if suppression:
            raise SuppressedContactError("Este e-mail está bloqueado ou descadastrado e não pode ser atribuído ao contato.")
        data["email"] = normalized
        contact.normalized_email = normalized
    # Status não é aceito do cliente: só os endpoints explícitos podem bloquear.
    data.pop("status", None)
    for key, value in data.items():
        setattr(contact, key, value)
    _commit(session)
    return contact


def suppress_contact(session: Session, contact_id: int, kind: SuppressionType, reason: str | None) -> Contact:
    repo = Repository(session)
    contact = repo.contact(contact_id)
    if contact is None:
        raise NotFoundError("Contato não encontrado.")
    prior = repo.suppression(contact.normalized_email)
    if prior is None:
        repo.add_suppression(ContactSuppression(normalized_email=contact.normalized_email, type=kind, reason=reason))
    elif kind == SuppressionType.UNSUBSCRIBE:
        prior.type = kind
        prior.reason = reason or prior.reason
    effective_type = prior.type if prior and prior.type == SuppressionType.UNSUBSCRIBE else kind
    contact.status = ContactStatus.UNSUBSCRIBED if effective_type == SuppressionType.UNSUBSCRIBE else ContactStatus.BLOCKED
    contact.block_reason = reason or ("Descadastrado." if kind == SuppressionType.UNSUBSCRIBE else "Bloqueado.")
    _commit(session)
    return contact
