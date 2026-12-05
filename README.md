<p align="center">
 <img width="60" height="60" alt="Noggin Logo" src="https://github.com/user-attachments/assets/129193a7-5671-41fb-bda4-67996e95224f" />
</p>



<p align="center">
  <img src="https://readme-typing-svg.demolab.com?font=JetBrains+Mono&weight=600&size=24&duration=2800&pause=900&color=2D8CFF&center=true&vCenter=true&width=750&lines=Learning+that+adapts+to+you.;Built+with+neurodiversity+in+mind.;Different+minds.+Different+ways+to+learn.;Not+one+way+to+understand." alt="Noggin animated tagline" />
</p>


<p align="center">
  <a href="https://noggin.folarera-kassim.workers.dev/">Visit Noggin</a> ·
  <a href="https://github.com/NCCL-Research/Noggin/issues">Issues</a> ·
  <a href="https://github.com/NCCL-Research/noggimigo">Noggimigo</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Status-In%20Development-2D8CFF?style=for-the-badge" alt="In development" />
  <img src="https://img.shields.io/badge/License-Apache%202.0-182943?style=for-the-badge" alt="Apache 2.0" />
  <img src="https://img.shields.io/badge/React-TypeScript-2D8CFF?style=for-the-badge" alt="React and TypeScript" />
</p>

---

## 01. The idea

**The learner shouldn't have to fit the software. The software should make room for the learner.**

Most digital learning environments are built around an assumed learner: one who processes information in a particular way, follows a particular pace, and responds to a particular teaching method.

Real learners are not that uniform.

Noggin is an attempt to build something different: an adaptive learning environment that takes neurodiversity seriously and makes room for different ways of processing, understanding, and engaging with information.

It is being developed with particular attention to learners with ADHD, autism, dyslexia, dyscalculia, and other learning and processing differences.

This isn't about putting learners into boxes. It's about giving them more ways to learn.

## 02. What we're building

Noggin brings together an educational environment and the tools that support it.

| System | Responsibility |
|---|---|
| **The Noggin App** | The learner-facing environment for accessing learning experiences. |
| **Noggimigo** | The AI-assisted tutoring project focused on reasoning, misconception diagnosis, and guided learning. |
| **Adaptive Learning** | The broader direction for adjusting learning experiences to individual needs. |
| **Progress & Reflection** | Helping learners understand their progress and learning development. |

Some of these are active development areas rather than completed features.

## 03. Noggimigo — the tutoring engine

<blockquote>
  An educational companion should do more than produce answers. It should help a learner understand how to reach them.
</blockquote>

Noggimigo is an ML project developed by Noggin Labs, the machine-learning division of the Neural Computation and Cognition Lab (NCCL).

Its development focuses on a question:

**Can a relatively small language model identify what a learner misunderstands, guide them through the reasoning, and distinguish a temporary mistake from a persistent misconception?**

The project explores:

- Misconception localization.
- Reasoning diagnosis.
- Socratic tutoring.
- Student knowledge representation.
- Deterministic educational verification.
- Local language-model deployment.

Noggimigo is developed separately from the main Noggin application.

→ [Explore Noggimigo](https://github.com/NCCL-Research/noggimigo)

## 04. Neurodiversity is not an afterthought

Noggin's design direction considers how different learners may experience the same educational interface.

| Area | Design considerations |
|---|---|
| Attention | Clear task structure, manageable interactions, and flexible pacing. |
| Sensory experience | Thoughtful visual hierarchy and control over unnecessary distractions. |
| Reading | Readable presentation and alternative ways to engage with explanations. |
| Mathematics | Visual representations and structured problem-solving. |
| Processing | Chunked information, explicit instructions, and room to think. |
| Learner autonomy | Meaningful choices about how to approach learning. |

These are design considerations, not assumptions about every person with a particular diagnosis. Learners should be able to express their own needs and preferences.

## 05. Design language

Noggin's visual identity uses a soft but structured palette.

| Token | Hex | Role |
|---|---|---|
| Curious Blue | `#2D8CFF` | Primary interaction colour |
| Buttercream | `#F5E6A8` | Warm accent |
| Ink Navy | `#182943` | Primary dark tone |
| Daydream | `#B9C5F2` | Secondary accent |
| Cloud | `#DCEAF7` | Supporting surface |
| Paper | `#F6F5F0` | Neutral background |

The goal is an interface that feels approachable without sacrificing clarity or usability.

## 06. Technology

Noggin's application and tutoring components use a web frontend and a Python backend.

| Technology | Purpose |
|---|---|
| React | User interface |
| TypeScript | Frontend development |
| Vite | Development and build tooling |
| Python | Backend services |
| Hugging Face | Local model ecosystem |
| Vitest | Frontend testing |

The repository's dependency files remain the source of truth for exact versions and installed packages.

## 07. Architecture

Noggin is moving toward a modular monolith architecture.

The intended separation keeps the learner-facing application, tutoring services, and supporting systems easier to develop and maintain.

```text
                    NOGGIN
                       |
          +------------+------------+
          |                         |
          v                         v
    LEARNER APP                LEARNING SYSTEMS
          |                         |
          v                         v
    USER EXPERIENCE             NOGGIMIGO
          |                         |
          |                    TUTORING LOGIC
          |                         |
          |                    MODEL ADAPTER
          |                         |
          +------------+------------+
                       |
                       v
                LEARNING EXPERIENCE
```

This is a conceptual architecture diagram, not a representation of every implemented runtime connection.

## 08. Getting started

### Requirements

- Node.js
- npm
- Python 3.10 or later for the backend

### Clone the repository

```bash
git clone https://github.com/NCCL-Research/Noggin.git
cd Noggin
```

### Install dependencies

```bash
npm install
```

### Run the frontend

```bash
npm run dev
```

### Backend setup

Create a virtual environment:

```bash
python -m venv .venv
```

Activate it on Windows:

```bash
.venv\Scripts\activate
```

On macOS/Linux:

```bash
source .venv/bin/activate
```

Install backend dependencies:

```bash
pip install -r backend/requirements.txt
```

Start the API:

```bash
uvicorn backend.app:app --reload --port 8000
```

Check the repository's current setup instructions if paths or commands have changed.

## 09. Development direction

Noggin is an evolving project. Its development priorities include:

| Area | Focus |
|---|---|
| Learner experience | Build a coherent, accessible learning environment. |
| Noggimigo | Improve reasoning diagnosis and guided tutoring. |
| Adaptivity | Explore meaningful, evidence-informed adaptation. |
| Accessibility | Improve interaction, readability, and learner control. |
| Progress | Develop useful ways to represent learning development. |
| Architecture | Improve separation of responsibilities and maintainability. |
| Safety | Strengthen privacy and safeguards before real learner-data use. |

## 10. Contributing

Noggin is developed through a combination of software engineering, educational thinking, accessibility work, and experimentation.

Contributions and constructive feedback are welcome.

Areas of interest include:

- Frontend and backend development.
- Accessibility engineering.
- Educational technology.
- Human-computer interaction.
- Responsible AI.
- Computational neuroscience.
- Testing and documentation.

When submitting an issue or pull request, explain the problem, describe the proposed change, and include relevant reproduction steps or tests.

Please do not share private learner information in issues or pull requests.

## 11. Privacy and responsible development

Noggin is intended for an educational audience that includes children. That makes privacy and safety core engineering concerns.

The project aims to minimize unnecessary data collection, keep AI functionality within defined boundaries, and avoid presenting educational software as medical or diagnostic support.

Development and testing systems should not be assumed to be ready for real learner records without an appropriate security and privacy review.

---
