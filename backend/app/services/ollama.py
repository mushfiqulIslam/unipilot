import httpx
import os

OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
OLLAMA_MODEL    = os.getenv("OLLAMA_MODEL", "llama3")


async def generate(prompt: str) -> str:
    async with httpx.AsyncClient(timeout=120.0) as client:
        resp = await client.post(
            f"{OLLAMA_BASE_URL}/api/generate",
            json={"model": OLLAMA_MODEL, "prompt": prompt, "stream": False},
        )
        resp.raise_for_status()
        return resp.json()["response"]


def _text(field) -> str:
    """Safely extract text from a localised field {'en': ..., 'fi': ...} or plain string."""
    if isinstance(field, dict):
        return field.get("en") or field.get("fi") or next(iter(field.values()), "")
    return str(field) if field else ""


# ── Plan Polish ──────────────────────────────────────────────────

def build_plan_polish_prompt(assignment: dict, course: dict, student_plan: str) -> str:
    assignment_name = _text(assignment.get("name", ""))
    assignment_desc = _text(assignment.get("description", ""))
    due_date        = assignment.get("dueDate", "")
    asgn_type       = assignment.get("type", "")
    course_name     = _text(course.get("name", ""))
    course_code     = course.get("code", "")

    return f"""You are an academic coach helping a university student improve their study plan.
Your role is to give feedback ONLY — you must NOT do the assignment for the student.

Course: {course_name} ({course_code})
Assignment: {assignment_name}
Type: {asgn_type}
Due date: {due_date}
Assignment description: {assignment_desc}

The student has written the following plan:
\"\"\"{student_plan}\"\"\"

Review the student's plan and:
1. Give honest, constructive feedback on whether the plan is realistic and complete
2. Point out anything missing or that needs more attention
3. Suggest improvements — but keep the student's own ideas and approach intact
4. Write an improved version of their plan based on their own words (do not add new content they didn't mention)

IMPORTANT: You are a coach, not a ghostwriter. Preserve the student's voice and ideas.

You MUST respond with valid JSON only. No markdown, no explanation, no code fences.
Return exactly this structure:
{{
  "feedback": "overall feedback paragraph",
  "suggestions": ["suggestion 1", "suggestion 2", "suggestion 3"],
  "improved_plan": "the student's plan rewritten more clearly and completely"
}}"""


# ── Assignment Polish ────────────────────────────────────────────

def build_assignment_polish_prompt(assignment: dict, student_draft: str) -> str:
    assignment_name = _text(assignment.get("name", ""))
    asgn_type       = assignment.get("type", "")

    return f"""You are an academic writing assistant helping a university student improve their writing quality.
Your role is to improve grammar, clarity, and academic tone ONLY.
You must NEVER change the student's ideas, arguments, or content.

Assignment: {assignment_name} ({asgn_type})

The student has written the following draft:
\"\"\"{student_draft}\"\"\"

Your task:
1. Fix grammar and spelling errors
2. Improve sentence clarity and flow
3. Raise the academic tone where needed
4. Keep ALL of the student's original ideas, arguments, and structure intact
5. Do not add new ideas or remove existing ones

IMPORTANT: This is the student's own work. You are only improving the language, not the content.

You MUST respond with valid JSON only. No markdown, no explanation, no code fences.
Return exactly this structure:
{{
  "polished_text": "the improved version of the student's draft",
  "changes_summary": "a short paragraph summarising what language improvements were made",
  "tone_notes": "specific notes on academic tone improvements"
}}"""


# ── Email Draft ──────────────────────────────────────────────────

def build_email_draft_prompt(request_data: dict) -> str:
    teacher_name = request_data.get("teacher_name", "")
    course_code  = request_data.get("course_code", "")
    course_name  = request_data.get("course_name", "")
    topic        = request_data.get("topic", "")
    tone         = request_data.get("tone", "polite")

    tone_guide = {
        "formal":  "Use formal academic language. Be concise and professional.",
        "polite":  "Be warm, respectful, and polite. Keep it friendly but professional.",
        "urgent":  "Be direct and clear about urgency. Keep it short and to the point.",
    }.get(tone, "Be polite and professional.")

    return f"""You are helping a university student write an email to their professor.

Teacher: {teacher_name}
Course: {course_name} ({course_code})
Topic: {topic}
Tone instruction: {tone_guide}

Write a complete email including subject line and body.
The student's name is Aino Mäkinen.

You MUST respond with valid JSON only. No markdown, no explanation, no code fences.
Return exactly this structure:
{{
  "subject": "",
  "body": ""
}}"""
