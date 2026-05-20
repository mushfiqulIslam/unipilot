import httpx
import os

OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
OLLAMA_MODEL    = os.getenv("OLLAMA_MODEL", "llama3")


async def generate(prompt: str) -> str:
    async with httpx.AsyncClient() as client:
        resp = await client.post(
            f"{OLLAMA_BASE_URL}/api/generate",
            json={"model": OLLAMA_MODEL, "prompt": prompt, "stream": False},
        )
        resp.raise_for_status()
        return resp.json()["response"]


def build_assignment_plan_prompt(assignment: dict, course: dict) -> str:
    return f"""
You are an academic planning assistant. Based on the following course and assignment details, create a step-by-step plan.

Course name: {course['name']}
Course code: {course['code']}
Assignment name: {assignment['name']}
Description: {assignment['description']}
Due date: {assignment['dueDate']}
Type: {assignment['type']}
Priority: {assignment['priority']}

You MUST respond with valid JSON only. No markdown, no explanation, no code fences.
Return exactly this structure:
{{
  "steps": [
    {{"step": 1, "title": "", "description": "", "estimated_hours": 0, "suggested_date": ""}}
  ],
  "total_estimated_hours": 0,
  "tips": []
}}
"""


def build_email_draft_prompt(request_data: dict) -> str:
    return f"""
You are an email assistant for a university student. Draft an email based on the following details.

Teacher name: {request_data['teacher_name']}
Course code: {request_data['course_code']}
Course name: {request_data['course_name']}
Topic: {request_data['topic']}
Tone: {request_data['tone']}

You MUST respond with valid JSON only. No markdown, no explanation, no code fences.
Return exactly this structure:
{{
  "subject": "",
  "body": ""
}}
"""
