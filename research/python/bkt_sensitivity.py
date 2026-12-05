"""Deterministic BKT learning-rate sensitivity experiment.

This is a model-behaviour analysis using synthetic response histories, not
learner data and not a parameter-estimation procedure.
"""
from __future__ import annotations

import argparse
import csv
from pathlib import Path
from typing import Iterable

from backend.learning.bkt import BKTParameters, initial_state, update_knowledge_state

SCENARIOS: dict[str, tuple[bool, ...]] = {
    "all_correct": (True, True, True, True, True),
    "all_incorrect": (False, False, False, False, False),
    "alternating": (True, False, True, False, True, False),
    "correct_then_incorrect": (True, True, True, False, False, False),
    "incorrect_then_correct": (False, False, False, True, True, True),
}
LEARNING_RATES = (0.0, 0.05, 0.1, 0.2)


def final_mastery(
    responses: Iterable[bool],
    *,
    p_learn: float,
    p_initial: float = 0.2,
    p_guess: float = 0.2,
    p_slip: float = 0.1,
) -> float:
    """Return the final post-transition mastery probability for one history."""
    parameters = BKTParameters(p_initial, p_learn, p_guess, p_slip)
    state = initial_state(parameters)
    for response in responses:
        result = update_knowledge_state(state, correct=response, parameters=parameters)
        state = result.state
    return state.p_mastered


def sensitivity_rows() -> list[dict[str, str]]:
    """Evaluate fixed response histories across a small learning-rate grid."""
    rows = []
    for scenario, responses in SCENARIOS.items():
        for learning_rate in LEARNING_RATES:
            estimate = final_mastery(responses, p_learn=learning_rate)
            rows.append(
                {
                    "scenario": scenario,
                    "p_learn": f"{learning_rate:.2f}",
                    "observations": str(len(responses)),
                    "final_mastery": f"{estimate:.15g}",
                }
            )
    return rows


def write_results(path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    rows = sensitivity_rows()
    with path.open("w", newline="", encoding="utf-8") as output:
        writer = csv.DictWriter(output, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--output",
        type=Path,
        default=Path("research/results/bkt_learning_rate_sensitivity_python.csv"),
    )
    args = parser.parse_args()
    write_results(args.output)
    print(f"Wrote {len(sensitivity_rows())} rows to {args.output}")


if __name__ == "__main__":
    main()
