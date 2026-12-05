"""Julia implementation of the deterministic BKT sensitivity experiment."""

using Printf
include("bkt.jl")

const BKT_SCENARIOS = [
    ("all_correct", Bool[1, 1, 1, 1, 1]),
    ("all_incorrect", Bool[0, 0, 0, 0, 0]),
    ("alternating", Bool[1, 0, 1, 0, 1, 0]),
    ("correct_then_incorrect", Bool[1, 1, 1, 0, 0, 0]),
    ("incorrect_then_correct", Bool[0, 0, 0, 1, 1, 1]),
]
const BKT_LEARNING_RATES = [0.0, 0.05, 0.1, 0.2]

"""Compute the final mastery estimate for one fixed binary response history."""
function final_mastery(
    responses::AbstractVector{Bool};
    p_learn::Real,
    p_initial::Real=0.2,
    p_guess::Real=0.2,
    p_slip::Real=0.1,
)
    parameters = BKTParameters(p_initial, p_learn, p_guess, p_slip)
    current = initial_state(parameters)
    for response in responses
        result = update_knowledge_state(
            current; correct=response, parameters=parameters
        )
        current = state(result)
    end
    return current.p_mastered
end

"""Return rows matching the Python experiment's output schema."""
function sensitivity_rows()
    rows = NamedTuple[]
    for (scenario, responses) in BKT_SCENARIOS
        for learning_rate in BKT_LEARNING_RATES
            estimate = final_mastery(responses; p_learn=learning_rate)
            push!(rows, (
                scenario=scenario,
                p_learn=@sprintf("%.2f", learning_rate),
                observations=string(length(responses)),
                final_mastery=@sprintf("%.15g", estimate),
            ))
        end
    end
    return rows
end

function write_sensitivity_results(path::AbstractString)
    mkpath(dirname(abspath(path)))
    open(path, "w") do output
        println(output, "scenario,p_learn,observations,final_mastery")
        for row in sensitivity_rows()
            println(output, join((row.scenario, row.p_learn, row.observations, row.final_mastery), ","))
        end
    end
    return path
end

if abspath(PROGRAM_FILE) == @__FILE__
    output = isempty(ARGS) ? "research/results/bkt_learning_rate_sensitivity_julia.csv" : ARGS[1]
    write_sensitivity_results(output)
    println("Wrote $(length(sensitivity_rows())) rows to $output")
end
