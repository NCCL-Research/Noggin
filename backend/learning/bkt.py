"""A small, pure-Python Bayesian Knowledge Tracing (BKT) baseline.

This module estimates mastery of one binary knowledge component from binary
correct/incorrect observations. Parameters must be supplied by the caller;
this module does not claim that any parameter values are calibrated for Noggin.
"""
from __future__ import annotations

from dataclasses import dataclass
from math import isfinite


@dataclass(frozen=True, slots=True)
class BKTParameters:
    """BKT parameters for one knowledge component.

    p_initial: prior probability the component is mastered before observations.
    p_learn: probability of transitioning from unmastered to mastered after an
        observation opportunity.
    p_guess: probability of a correct response while not having mastered it.
    p_slip: probability of an incorrect response while having mastered it.
    """

    p_initial: float
    p_learn: float
    p_guess: float
    p_slip: float

    def __post_init__(self) -> None:
        values = {
            "p_initial": self.p_initial,
            "p_learn": self.p_learn,
            "p_guess": self.p_guess,
            "p_slip": self.p_slip,
        }
        for name, value in values.items():
            if not isinstance(value, (int, float)) or not isfinite(value):
                raise ValueError(f"{name} must be a finite number")
            if not 0.0 <= value <= 1.0:
                raise ValueError(f"{name} must be between 0 and 1")
        if self.p_guess + self.p_slip >= 1.0:
            raise ValueError("p_guess + p_slip must be less than 1 for informative observations")


@dataclass(frozen=True, slots=True)
class KnowledgeState:
    """Current probability that a single knowledge component is mastered."""

    p_mastered: float

    def __post_init__(self) -> None:
        if not isinstance(self.p_mastered, (int, float)) or not isfinite(self.p_mastered):
            raise ValueError("p_mastered must be a finite number")
        if not 0.0 <= self.p_mastered <= 1.0:
            raise ValueError("p_mastered must be between 0 and 1")


@dataclass(frozen=True, slots=True)
class BKTUpdate:
    """Auditable decomposition of one BKT observation update."""

    prior_mastery: float
    posterior_after_response: float
    predicted_mastery_after_learning: float
    response_probability: float
    correct: bool

    @property
    def state(self) -> KnowledgeState:
        return KnowledgeState(self.predicted_mastery_after_learning)


def initial_state(parameters: BKTParameters) -> KnowledgeState:
    """Create a state from the component's specified prior probability."""
    return KnowledgeState(parameters.p_initial)


def update_knowledge_state(
    state: KnowledgeState,
    *,
    correct: bool,
    parameters: BKTParameters,
) -> BKTUpdate:
    """Update one component's mastery probability after a binary response.

    First apply Bayes' rule to the observed response, then apply the learning
    transition. The returned intermediate posterior makes the evidence update
    distinguishable from the model's assumed learning transition.
    """
    if not isinstance(state, KnowledgeState):
        raise TypeError("state must be a KnowledgeState")
    if type(correct) is not bool:
        raise TypeError("correct must be a bool")
    if not isinstance(parameters, BKTParameters):
        raise TypeError("parameters must be BKTParameters")

    prior = float(state.p_mastered)
    if correct:
        likelihood_if_mastered = 1.0 - parameters.p_slip
        likelihood_if_unmastered = parameters.p_guess
    else:
        likelihood_if_mastered = parameters.p_slip
        likelihood_if_unmastered = 1.0 - parameters.p_guess

    response_probability = (
        prior * likelihood_if_mastered
        + (1.0 - prior) * likelihood_if_unmastered
    )
    if response_probability == 0.0:
        raise ArithmeticError("observation has zero probability under this model")

    posterior = prior * likelihood_if_mastered / response_probability
    predicted = posterior + (1.0 - posterior) * parameters.p_learn

    return BKTUpdate(
        prior_mastery=prior,
        posterior_after_response=posterior,
        predicted_mastery_after_learning=predicted,
        response_probability=response_probability,
        correct=correct,
    )
