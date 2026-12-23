import json
import pytest
from backend.noggimigo.ollama_provider import OllamaLocalTutor

VALID = {
    "student_facing_message": "What happens if you split each half into two equal parts?",
    "pedagogical_action": "ASK_GUIDING_QUESTION",
    "misconception_candidates": [],
    "requires_verification": True,
}

class FakeResponse:
    def __init__(self, payload): self.payload = payload
    def __enter__(self): return self
    def __exit__(self, *args): return False
    def read(self): return json.dumps(self.payload).encode("utf-8")

def fake_opener(payload, captured):
    def opener(request, *, timeout):
        captured.update(url=request.full_url, timeout=timeout,
                        body=json.loads(request.data.decode("utf-8")))
        return FakeResponse(payload)
    return opener

def test_ollama_posts_local_chat_and_parses_contract():
    captured = {}
    tutor = OllamaLocalTutor(opener=fake_opener(
        {"message": {"role": "assistant", "content": json.dumps(VALID)}}, captured))
    assert tutor.generate("Prompt", "Response") == VALID
    assert captured["url"] == "http://localhost:11434/api/chat"
    assert captured["body"]["model"] == "llama3.2:latest"
    assert captured["body"]["stream"] is False
    assert captured["body"]["format"] == "json"
    assert captured["body"]["options"]["temperature"] == 0

def test_ollama_rejects_missing_message_content():
    tutor = OllamaLocalTutor(opener=fake_opener({"message": {"role": "assistant"}}, {}))
    with pytest.raises(RuntimeError, match="message content"):
        tutor.generate("Prompt", "Response")

@pytest.mark.parametrize("kwargs", [
    {"model": ""}, {"base_url": ""}, {"timeout": 0}, {"timeout": True},
    {"max_new_tokens": 0}, {"max_new_tokens": True},
])
def test_ollama_rejects_invalid_configuration(kwargs):
    with pytest.raises(ValueError): OllamaLocalTutor(**kwargs)

def test_ollama_connection_errors_propagate():
    def broken(request, *, timeout): raise TimeoutError("Ollama timed out")
    with pytest.raises(TimeoutError):
        OllamaLocalTutor(opener=broken).generate("Prompt", "Response")
