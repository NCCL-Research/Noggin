# Bayesian Knowledge Tracing baseline (BKT-BASE-01)

## Status

Implemented as a pure, deterministic research baseline. It is not yet connected to learner records or used to make instructional decisions. The implementation has unit tests; its parameters have not been calibrated on Noggin learner data, and predictive validity has not been established.

## Research purpose

Estimate the probability that one explicitly defined knowledge component is mastered, given a sequence of binary correct/incorrect responses. This is a component-level latent-state estimate, not a global measure of intelligence, ability, motivation, diagnosis, or learning style.

## Model

For one knowledge component, let L_t be the latent event that the component is mastered before response t. The model uses four parameters:

- P(L_0): initial mastery prior;
- P(T): learning-transition probability after an observation opportunity;
- P(G): probability of a correct response without mastery (guess);
- P(S): probability of an incorrect response despite mastery (slip).

For a correct response, Bayes' rule gives:

P(L_t | C_t) = [P(L_t)(1-P(S))] / [P(L_t)(1-P(S)) + (1-P(L_t))P(G)].

For an incorrect response:

P(L_t | I_t) = [P(L_t)P(S)] / [P(L_t)P(S) + (1-P(L_t))(1-P(G))].

The learning transition then gives the next prior:

P(L_(t+1)) = P(L_t | O_t) + (1-P(L_t | O_t))P(T),

where O_t is the observed response. The implementation returns both the response-conditioned posterior and the post-transition probability so evidence and assumed learning are not conflated.

## Assumptions and limitations

- Each update concerns one explicitly tagged knowledge component; the current API does not yet manage component identifiers or multi-skill questions.
- Responses are binary. Partial credit, hints, response confidence, and open-ended reasoning are not represented.
- The basic model assumes fixed parameters and no forgetting. It does not model spacing, item difficulty, dependence between questions, or transfer between components.
- Guess and slip are model parameters, not observed learner traits.
- A probability is conditional on the model and its assumptions; it is not a direct measurement of knowledge.
- The implementation does not choose interventions, alter progression, or expose learner-level predictions through an API.

## Parameter policy

All four parameters are explicit inputs. Tests use synthetic demonstration values only. Before deployment or research claims, parameters need a defensible estimation procedure and evaluation on appropriately consented, privacy-reviewed data. A baseline comparison should include a transparent non-BKT rule and report calibration and predictive performance on held-out learners or sessions, avoiding leakage across a learner's observations.

## Next research questions

1. What is the operational definition and granularity of a knowledge component in Noggin's curriculum?
2. Can assessment items be mapped to components with sufficient content validity?
3. Are the model's predictions calibrated, and do they outperform simple baselines?
4. Does adding forgetting, item difficulty, or hint-use indicators improve held-out prediction enough to justify added complexity?
5. Does using model estimates to select instructional support improve learning outcomes in a controlled evaluation?

## Implementation

- Domain implementation: backend/learning/bkt.py
- Unit tests: backend/tests/test_bkt.py
- Run from the repository root: python -m pytest backend/tests/test_bkt.py


## Independent Julia implementation

A dependency-free Julia implementation is maintained alongside the Python baseline to check numerical agreement across two independent implementations. Both implementations consume the same CSV test vectors.

- Julia implementation: `research/julia/bkt.jl`
- Julia tests: `research/julia/test_bkt.jl`
- Shared vectors: `research/bkt/shared_bkt_vectors.csv`
- Run Python tests: `python -m pytest backend/tests/test_bkt.py`
- Run Julia tests from the repository root: `julia research/julia/test_bkt.jl`

The shared vectors check the response-conditioned posterior, the post-learning transition probability, and the response probability to an absolute tolerance of `1e-12`. This is an implementation-consistency check against fixed examples, not evidence of empirical validity, parameter calibration, or correctness of the BKT assumptions.
