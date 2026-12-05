import pytest

from backend.learning.bkt import (
    BKTParameters,
    KnowledgeState,
    initial_state,
    update_knowledge_state,
)


@pytest.fixture
def parameters():
    # Synthetic demonstration values only; not calibrated Noggin parameters.
    return BKTParameters(p_initial=0.2, p_learn=0.1, p_guess=0.2, p_slip=0.1)


def test_initial_state_uses_component_prior(parameters):
    assert initial_state(parameters) == KnowledgeState(0.2)


def test_correct_response_increases_response_posterior(parameters):
    result = update_knowledge_state(initial_state(parameters), correct=True, parameters=parameters)
    assert result.posterior_after_response > result.prior_mastery
    assert result.predicted_mastery_after_learning >= result.posterior_after_response
    assert result.state.p_mastered == result.predicted_mastery_after_learning


def test_incorrect_response_decreases_response_posterior(parameters):
    result = update_knowledge_state(initial_state(parameters), correct=False, parameters=parameters)
    assert result.posterior_after_response < result.prior_mastery
    assert result.predicted_mastery_after_learning >= result.posterior_after_response


def test_sequence_is_deterministic_and_updates_from_previous_state(parameters):
    state = initial_state(parameters)
    first = update_knowledge_state(state, correct=True, parameters=parameters)
    second = update_knowledge_state(first.state, correct=False, parameters=parameters)
    repeated = update_knowledge_state(first.state, correct=False, parameters=parameters)
    assert second == repeated
    assert second.prior_mastery == first.predicted_mastery_after_learning


@pytest.mark.parametrize(
    "values",
    [
        (-0.1, 0.1, 0.2, 0.1),
        (0.2, 1.1, 0.2, 0.1),
        (0.2, 0.1, 0.8, 0.2),
        (float("nan"), 0.1, 0.2, 0.1),
        (0.2, float("inf"), 0.2, 0.1),
    ],
)
def test_invalid_parameters_are_rejected(values):
    with pytest.raises(ValueError):
        BKTParameters(*values)


def test_invalid_state_probability_is_rejected():
    with pytest.raises(ValueError):
        KnowledgeState(1.01)


def test_non_boolean_response_is_rejected(parameters):
    with pytest.raises(TypeError):
        update_knowledge_state(initial_state(parameters), correct=1, parameters=parameters)


def test_shared_python_julia_numerical_vectors(parameters):
    import csv
    from pathlib import Path

    fixture_path = (
        Path(__file__).resolve().parents[2]
        / "research"
        / "bkt"
        / "shared_bkt_vectors.csv"
    )
    with fixture_path.open(newline="", encoding="utf-8") as fixture:
        for vector in csv.DictReader(fixture):
            vector_parameters = BKTParameters(
                p_initial=float(vector["p_prior"]),
                p_learn=float(vector["p_learn"]),
                p_guess=float(vector["p_guess"]),
                p_slip=float(vector["p_slip"]),
            )
            result = update_knowledge_state(
                initial_state(vector_parameters),
                correct=vector["correct"] == "true",
                parameters=vector_parameters,
            )
            assert result.posterior_after_response == pytest.approx(
                float(vector["expected_posterior"]), abs=1e-12
            )
            assert result.predicted_mastery_after_learning == pytest.approx(
                float(vector["expected_predicted"]), abs=1e-12
            )
            assert result.response_probability == pytest.approx(
                float(vector["expected_response_probability"]), abs=1e-12
            )
