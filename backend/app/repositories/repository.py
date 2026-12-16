"""Consultas e gravações SQLAlchemy sem decisões de fluxo HTTP."""

from sqlalchemy import exists, select
from sqlalchemy.orm import Session, selectinload

from app.domain.models import Company, Contact, ContactStatus, ContactSuppression


class Repository:
    def __init__(self, session: Session):
        self.session = session

    def company(self, company_id: int) -> Company | None:
        return self.session.get(Company, company_id)

    def companies(self, offset: int, limit: int) -> list[Company]:
        return list(self.session.scalars(select(Company).order_by(Company.id).offset(offset).limit(limit)))

    def company_by_domain(self, domain: str) -> Company | None:
        return self.session.scalar(select(Company).where(Company.domain == domain))

    def add_company(self, company: Company) -> Company:
        self.session.add(company)
        self.session.flush()
        return company

    def company_has_contacts(self, company_id: int) -> bool:
        return bool(self.session.scalar(select(exists().where(Contact.company_id == company_id))))

    def delete_company(self, company: Company) -> None:
        self.session.delete(company)

    def contact(self, contact_id: int) -> Contact | None:
        return self.session.scalar(select(Contact).options(selectinload(Contact.company)).where(Contact.id == contact_id))

    def contact_by_email(self, email: str) -> Contact | None:
        return self.session.scalar(select(Contact).where(Contact.normalized_email == email))

    def contacts(self, offset: int, limit: int, status: ContactStatus | None) -> list[Contact]:
        query = select(Contact).options(selectinload(Contact.company)).order_by(Contact.id)
        if status:
            query = query.where(Contact.status == status)
        return list(self.session.scalars(query.offset(offset).limit(limit)))

    def suppression(self, email: str) -> ContactSuppression | None:
        return self.session.scalar(select(ContactSuppression).where(ContactSuppression.normalized_email == email))

    def add_contact(self, contact: Contact) -> Contact:
        self.session.add(contact)
        self.session.flush()
        return contact

    def add_suppression(self, suppression: ContactSuppression) -> None:
        self.session.add(suppression)
        self.session.flush()

