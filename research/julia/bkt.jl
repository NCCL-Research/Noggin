"""A dependency-free Julia implementation of the single-component BKT baseline."""

struct BKTParameters
    p_initial::Float64
    p_learn::Float64
    p_guess::Float64
    p_slip::Float64

    function BKTParameters(p_initial::Real, p_learn::Real, p_guess::Real, p_slip::Real)
        values = (p_initial, p_learn, p_guess, p_slip)
        names = ("p_initial", "p_learn", "p_guess", "p_slip")
        for (name, value) in zip(names, values)
            value isa Bool && throw(ArgumentError("$name must be a real number, not Bool"))
            isfinite(value) || throw(ArgumentError("$name must be finite"))
            0 <= value <= 1 || throw(ArgumentError("$name must be between 0 and 1"))
        end
        p_guess + p_slip < 1 ||
            throw(ArgumentError("p_guess + p_slip must be less than 1 for informative observations"))
        new(Float64(p_initial), Float64(p_learn), Float64(p_guess), Float64(p_slip))
    end
end

struct KnowledgeState
    p_mastered::Float64

    function KnowledgeState(p_mastered::Real)
        p_mastered isa Bool && throw(ArgumentError("p_mastered must be a real number, not Bool"))
        isfinite(p_mastered) || throw(ArgumentError("p_mastered must be finite"))
        0 <= p_mastered <= 1 || throw(ArgumentError("p_mastered must be between 0 and 1"))
        new(Float64(p_mastered))
    end
end

struct BKTUpdate
    prior_mastery::Float64
    posterior_after_response::Float64
    predicted_mastery_after_learning::Float64
    response_probability::Float64
    correct::Bool
end

state(update::BKTUpdate) = KnowledgeState(update.predicted_mastery_after_learning)

"""Create the initial state from the specified prior mastery probability."""
initial_state(parameters::BKTParameters) = KnowledgeState(parameters.p_initial)

"""
    update_knowledge_state(current_state; correct, parameters)

Apply the response likelihood with Bayes' rule, then apply the learning
transition. Both intermediate and post-transition probabilities are returned.
"""
function update_knowledge_state(
    current_state::KnowledgeState;
    correct::Bool,
    parameters::BKTParameters,
)
    prior = current_state.p_mastered
    if correct
        likelihood_mastered = 1.0 - parameters.p_slip
        likelihood_unmastered = parameters.p_guess
    else
        likelihood_mastered = parameters.p_slip
        likelihood_unmastered = 1.0 - parameters.p_guess
    end

    response_probability =
        prior * likelihood_mastered + (1.0 - prior) * likelihood_unmastered
    response_probability == 0.0 &&
        throw(DomainError(response_probability, "observation has zero probability under this model"))

    posterior = prior * likelihood_mastered / response_probability
    predicted = posterior + (1.0 - posterior) * parameters.p_learn

    return BKTUpdate(prior, posterior, predicted, response_probability, correct)
end
