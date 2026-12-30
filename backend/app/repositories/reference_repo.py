from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.category import Category
from app.models.location import Location


def get_active_category(db: Session, category_id: int) -> Category | None:
    stmt = select(Category).where(Category.id == category_id, Category.is_active.is_(True))
    return db.scalar(stmt)


def get_active_location(db: Session, location_id: int) -> Location | None:
    stmt = select(Location).where(Location.id == location_id, Location.is_active.is_(True))
    return db.scalar(stmt)


def list_active_categories(db: Session) -> list[Category]:
    stmt = select(Category).where(Category.is_active.is_(True)).order_by(Category.name.asc())
    return list(db.scalars(stmt).all())


def list_active_locations(db: Session) -> list[Location]:
    stmt = (
        select(Location)
        .where(Location.is_active.is_(True))
        .order_by(Location.building.asc(), Location.floor.asc(), Location.room_number.asc())
    )
    return list(db.scalars(stmt).all())
