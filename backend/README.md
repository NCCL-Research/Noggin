# Noggimigo API

This FastAPI adapter connects Noggin's learner-facing Noggimigo panel to the expanded tutoring session runtime in `backend/noggimigo`. Its optional Ollama provider follows the local Ollama adapter contract in the standalone [Noggimigo project](https://github.com/NCCL-Research/noggimigo).

## Local development

```bash
python -m venv .venv
pip install -r backend/requirements.txt
uvicorn backend.app:app --reload --port 8000
```

## Enable the local Ollama model

Install Ollama and pull the model on the same machine that runs the backend:

```bash
ollama pull llama3.2:latest
ollama serve
```

Set these backend environment variables:

```bash
NOGGIMIGO_ENABLE_LOCAL_MODEL=1
NOGGIMIGO_PROVIDER=ollama
NOGGIMIGO_OLLAMA_MODEL=llama3.2:latest
NOGGIMIGO_OLLAMA_BASE_URL=http://localhost:11434
NOGGIN_ALLOWED_ORIGINS=http://localhost:5173
```

Set `VITE_NOGGIMIGO_API_URL=http://localhost:8000` in the frontend environment before building.

Ollama is called only by the backend. Do not expose port 11434 publicly or call Ollama directly from the browser. A deployed frontend needs a reachable HTTPS API endpoint; the backend must be able to reach the machine running Ollama. A public browser's `localhost` is the visitor's device, not the server.

Ollama is the default provider when local model generation is enabled. To use Hugging Face instead, set `NOGGIMIGO_PROVIDER=huggingface` and install `backend/requirements-local-model.txt`.

The language model proposes wording only. Deterministic answer verification, lesson progression, and pedagogical validation remain authoritative. Provider failures fall back to deterministic feedback. Sessions are process-local and ephemeral; do not send names, school identifiers, or sensitive learner information.

**Curriculum note:** the standalone Noggimigo repository currently has a smaller built-in curriculum than Noggin's expanded backend registry. This integration preserves Noggin's existing lesson coverage rather than silently replacing it with the upstream package's narrower lesson set. A later curriculum reconciliation should make that relationship explicit.
