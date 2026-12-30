from pydantic import BaseModel, ConfigDict


class CategoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    description: str | None = None
    is_active: bool


class LocationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    building: str
    floor: str
    room_number: str
    is_active: bool
