import pytest

from research.python.bkt_sensitivity import SCENARIOS, LEARNING_RATES, final_mastery, sensitivity_rows


def test_sensitivity_grid_has_all_scenario_rate_combinations():
    rows = sensitivity_rows()
    assert len(rows) == len(SCENARIOS) * len(LEARNING_RATES)
    assert len({(row["scenario"], row["p_learn"]) for row in rows}) == len(rows)


def test_higher_learning_rate_does_not_lower_estimate_for_fixed_history():
    for responses in SCENARIOS.values():
        estimates = [
            final_mastery(responses, p_learn=rate)
            for rate in LEARNING_RATES
        ]
        assert estimates == sorted(estimates)


def test_sensitivity_matches_shared_reference_fixture():
    import csv
    from pathlib import Path

    fixture = Path(__file__).resolve().parents[2] / "research" / "results" / "bkt_learning_rate_sensitivity_reference.csv"
    with fixture.open(newline="", encoding="utf-8") as source:
        expected = list(csv.DictReader(source))
    observed = sensitivity_rows()
    assert len(observed) == len(expected)
    for actual, reference in zip(observed, expected):
        assert actual["scenario"] == reference["scenario"]
        assert actual["p_learn"] == reference["p_learn"]
        assert actual["observations"] == reference["observations"]
        assert float(actual["final_mastery"]) == pytest.approx(
            float(reference["final_mastery"]), abs=1e-12
        )
