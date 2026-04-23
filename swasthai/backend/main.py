"""
SwasthAI – FastAPI Application Entry Point
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os

from database import seed_demo_data
from routers.auth import router as auth_router
from routers.chat import router as chat_router
from routers.health import router as health_router
from routers.reports import router as reports_router


app = FastAPI(
    title="SwasthAI API",
    description="Personalized Agentic Healthcare Assistant",
    version="1.0.0",
)

# CORS – allow React dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(auth_router)
app.include_router(chat_router)
app.include_router(health_router)
app.include_router(reports_router)


@app.on_event("startup")
async def startup_event():
    os.makedirs("uploads", exist_ok=True)
    await seed_demo_data()


@app.get("/")
async def root():
    return {
        "app": "SwasthAI",
        "version": "1.0.0",
        "status": "running",
        "docs": "/docs"
    }


@app.get("/health-check")
async def health_check():
    return {"status": "healthy"}
