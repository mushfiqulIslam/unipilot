from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import student, courses, assignments, ai

app = FastAPI(
    title="UniPilot API",
    description="Backend for UniPilot — AI academic copilot powered by Digivisio / HEDS data",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],   # Vite dev server
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(student.router)
app.include_router(courses.router)
app.include_router(assignments.router)
app.include_router(ai.router)


@app.get("/")
async def root():
    return {"status": "UniPilot API is running"}
