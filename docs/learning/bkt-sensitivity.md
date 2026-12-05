# BKT learning-rate sensitivity experiment (BKT-SENS-01)

## Question

How does the BKT post-transition mastery estimate change when the assumed learning-transition probability varies, while the initial prior, guess rate, slip rate, and observed response history are held fixed?

## Design

This deterministic model-behaviour experiment evaluates five synthetic response histories (all correct, all incorrect, alternating, correct-then-incorrect, and incorrect-then-correct) across four illustrative learning-transition probabilities (0, 0.05, 0.10, 0.20). The other parameters are fixed at p_initial = 0.20, p_guess = 0.20, and p_slip = 0.10. These values are demonstration inputs, not estimates from Noggin learners.

Both Python and Julia independently implement the sequence loop and emit the same four-column output schema. A shared reference CSV is used by both test suites. Numerical comparisons use absolute tolerance 1e-12.

## Interpretation

The experiment illustrates how strongly the model's final state can depend on its assumed learning-transition rate and on response order. In particular, histories with identical response counts can produce different estimates when order differs. The result is a property of this model and these chosen inputs; it is not evidence about actual learner behaviour or the true rate of learning.

This is a sensitivity demonstration, not parameter estimation, a randomized simulation of learners, or a predictive-validity study. It does not justify using any tested parameter values in the product.

## Reproduction

From the repository root:

```bash
python -m research.python.bkt_sensitivity --output research/results/bkt_learning_rate_sensitivity_python.csv
julia research/julia/bkt_sensitivity.jl research/results/bkt_learning_rate_sensitivity_julia.csv
python -m pytest backend/tests/test_bkt_sensitivity.py
julia research/julia/test_bkt_sensitivity.jl
```

## Files

- Python experiment: `research/python/bkt_sensitivity.py`
- Julia experiment: `research/julia/bkt_sensitivity.jl`
- Python tests: `backend/tests/test_bkt_sensitivity.py`
- Julia tests: `research/julia/test_bkt_sensitivity.jl`
- Shared reference values: `research/results/bkt_learning_rate_sensitivity_reference.csv`
