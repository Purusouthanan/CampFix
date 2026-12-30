from sqlalchemy.orm import Session

from app.models.category import Category
from app.models.location import Location
from app.repositories import reference_repo


def get_categories(db: Session) -> list[Category]:
    return reference_repo.list_active_categories(db)


def get_locations(db: Session) -> list[Location]:
    return reference_repo.list_active_locations(db)
