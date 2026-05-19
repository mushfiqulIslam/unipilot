import httpx
import os

OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
OLLAMA_MODEL    = os.getenv("OLLAMA_MODEL", "llama3")


async def generate(prompt: str) -> str:
    # Sends prompt to Ollama and returns the response text
    # POST http://localhost:11434/api/generate
    # Body: { "model": OLLAMA_MODEL, "prompt": prompt, "stream": false }
    pass


def build_assignment_plan_prompt(assignment: dict, course: dict) -> str:
    # Builds the prompt for the assignment planner
    # Includes: course name, assignment name, description, due date, type
    # Instructs Ollama to return a JSON with steps, estimated_hours, tips
    pass


def build_email_draft_prompt(request_data: dict) -> str:
    # Builds the prompt for the email assistant
    # Includes: teacher name, course, topic, tone preference
    # Instructs Ollama to return subject and body as JSON
    pass
