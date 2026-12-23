from fastapi.testclient import TestClient

from backend.app import app, _sessions

client = TestClient(app)


def setup_function():
    _sessions.clear()


def test_health_reports_deterministic_runtime():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["engine"] == "NoggimigoSession"
    assert response.json()["session_storage"] == "ephemeral-process-memory"
    assert response.json()["model_provider"] is None


def test_session_progression_is_deterministic():
    started = client.post("/api/sessions", json={"lesson_id": "fractions_intro"})
    assert started.status_code == 200
    payload = started.json()
    session_id = payload["session_id"]
    assert payload["prompt"]["progress"] == "1/2"

    wrong = client.post(f"/api/sessions/{session_id}/answer", json={"answer": "3/4"})
    assert wrong.status_code == 200
    assert wrong.json()["result"]["advanced"] is False
    assert wrong.json()["prompt"]["progress"] == "1/2"

    correct = client.post(f"/api/sessions/{session_id}/answer", json={"answer": "0.25"})
    assert correct.json()["result"]["advanced"] is True
    assert correct.json()["prompt"]["progress"] == "2/2"


def test_hints_do_not_advance_the_lesson():
    started = client.post("/api/sessions", json={"lesson_id": "algebra_intro"}).json()
    response = client.post(f"/api/sessions/{started['session_id']}/hint")
    assert response.status_code == 200
    assert response.json()["result"]["status"] == "HINT_REQUESTED"
    assert response.json()["prompt"]["progress"] == "1/2"


def test_unknown_lesson_and_session_are_rejected():
    assert client.post("/api/sessions", json={"lesson_id": "not-a-lesson"}).status_code == 404
    assert client.get("/api/sessions/missing").status_code == 404


def test_input_is_bounded():
    started = client.post("/api/sessions", json={"lesson_id": "fractions_intro"}).json()
    response = client.post(
        f"/api/sessions/{started['session_id']}/answer",
        json={"answer": "x" * 201},
    )
    assert response.status_code == 422


def test_session_can_be_explicitly_deleted():
    started = client.post("/api/sessions", json={"lesson_id": "fractions_intro"})
    session_id = started.json()["session_id"]

    deleted = client.delete(f"/api/sessions/{session_id}")
    assert deleted.status_code == 204
    assert client.get(f"/api/sessions/{session_id}").status_code == 404


def test_deleting_unknown_session_returns_404():
    response = client.delete("/api/sessions/missing")
    assert response.status_code == 404



def test_ollama_is_the_default_optional_provider(monkeypatch):
    import backend.app as api

    monkeypatch.setenv("NOGGIMIGO_ENABLE_LOCAL_MODEL", "1")
    monkeypatch.delenv("NOGGIMIGO_PROVIDER", raising=False)
    monkeypatch.setenv("NOGGIMIGO_OLLAMA_MODEL", "llama3.2:latest")
    api._model = None
    try:
        model = api._get_model()
        from backend.noggimigo.ollama_provider import OllamaLocalTutor
        assert isinstance(model, OllamaLocalTutor)
        assert model.model == "llama3.2:latest"
    finally:
        api._model = None


def test_huggingface_provider_remains_selectable(monkeypatch):
    import backend.app as api

    monkeypatch.setenv("NOGGIMIGO_ENABLE_LOCAL_MODEL", "1")
    monkeypatch.setenv("NOGGIMIGO_PROVIDER", "huggingface")
    api._model = None
    try:
        model = api._get_model()
        from backend.noggimigo.hf_provider import HuggingFaceLocalTutor
        assert isinstance(model, HuggingFaceLocalTutor)
    finally:
        api._model = None
