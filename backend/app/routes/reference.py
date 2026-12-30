from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.database import get_db
from app.models.category import Category
from app.models.location import Location
from app.models.user import User
from app.schemas.reference import CategoryResponse, LocationResponse
from app.services import reference_service

router = APIRouter(tags=["Reference Data"])


@router.get("/categories", response_model=list[CategoryResponse])
def list_categories(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> list[Category]:
    return reference_service.get_categories(db)


@router.get("/locations", response_model=list[LocationResponse])
def list_locations(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> list[Location]:
    return reference_service.get_locations(db)
