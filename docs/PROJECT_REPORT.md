# UniPilot — Project Report

> Learning Futures Hackathon · May 21-22, 2026 · Aalto University, Espoo, Finland

---

## Problem Statement

Dropout students face a **cold-start problem**: they return to their studies, face an assignment due in days, but lack clarity on what they need to learn first. The gap between the assignment requirements and what they remember creates anxiety and increases dropout risk.

## Solution

**UniPilot Assignment Coach** — A RAG-powered study planner that bridges teacher-provided course content with student assignments:

1. Student selects an upcoming assignment
2. Claude analyzes the task against course materials
3. System generates a personalized "learn these first" plan with direct links
4. A chat agent answers topic questions using actual course content

## Architecture

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, Tailwind CSS v4, React Router v6, Vite |
| Backend | Node.js 20, TypeScript, esbuild, AWS Lambda (API Gateway v2) |
| AI | Anthropic Claude Sonnet 4 (`@anthropic-ai/sdk`) |
| Storage | AWS DynamoDB, AWS S3 |
| Deployment | AWS CloudFormation, CloudFront, Innovation Sandbox |

## Features

### Phase 1 (Completed)
- Student dashboard with risk alerts and deadlines
- Course browser with community evaluations
- AI study plan coach (PlanPolish)
- Degree progress tracker with credit visualization

### Phase 2 (In Progress)
- **Assignment Coach**: RAG-powered prerequisite topic identification
- **Study Plan Generator**: Personalized learning path with topic ordering and time estimates
- **AI Chat Agent**: Course-context-grounded Q&A for topic understanding
- **Teacher-Student Bridge**: Content from course descriptions and study modules becomes actionable study guidance

## Data

The prototype uses realistic mock data conforming to the **Digivisio 2030 HEDS (Higher Education Data Specification)** data model. In production, this would connect to the actual Digivisio data platform shared by all Finnish higher education institutions.

### Mock Data Entities
- 5 Course Units (CS, Math, English)
- 5 Course Realizations (Spring 2025)
- 9 Assignments with descriptions, deadlines, and priorities
- 1 Student profile with credit progress
- 1 Degree Program with study module structure

The `data/heds-data/` directory contains 380 additional JSON files across 19 entity types for reference.

## Team
- Salman Prottoy
- Team members: 3-5

## Links
- **API**: AWS Lambda behind API Gateway
- **Frontend**: CloudFront distribution
- **Repository**: [GitHub](https://github.com/salmanprottoy/unipilot)
