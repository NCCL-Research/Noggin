using Test

include("bkt.jl")

@testset "Julia BKT implementation" begin
    @testset "shared Python/Julia numerical vectors" begin
        fixture_path = joinpath(@__DIR__, "..", "bkt", "shared_bkt_vectors.csv")
        lines = readlines(fixture_path)
        for line in lines[2:end]
            fields = split(strip(line), ',')
            p_initial, p_learn, p_guess, p_slip = parse.(Float64, fields[2:5])
            correct = fields[6] == "true"
            expected_posterior, expected_predicted, expected_response =
                parse.(Float64, fields[7:9])

            parameters = BKTParameters(p_initial, p_learn, p_guess, p_slip)
            result = update_knowledge_state(
                initial_state(parameters);
                correct=correct,
                parameters=parameters,
            )

            @test isapprox(result.posterior_after_response, expected_posterior; atol=1e-12, rtol=1e-12)
            @test isapprox(result.predicted_mastery_after_learning, expected_predicted; atol=1e-12, rtol=1e-12)
            @test isapprox(result.response_probability, expected_response; atol=1e-12, rtol=1e-12)
            @test result.prior_mastery == p_initial
            @test result.correct == correct
            @test state(result).p_mastered == result.predicted_mastery_after_learning
        end
    end

    @testset "input validation" begin
        @test_throws ArgumentError BKTParameters(-0.1, 0.1, 0.2, 0.1)
        @test_throws ArgumentError BKTParameters(0.2, 0.1, 0.8, 0.2)
        @test_throws ArgumentError KnowledgeState(1.01)
        @test_throws ArgumentError BKTParameters(true, 0.1, 0.2, 0.1)
    end

    @testset "sequence updates from the previous state" begin
        parameters = BKTParameters(0.2, 0.1, 0.2, 0.1)
        first = update_knowledge_state(
            initial_state(parameters); correct=true, parameters=parameters
        )
        second = update_knowledge_state(
            state(first); correct=false, parameters=parameters
        )
        repeated = update_knowledge_state(
            state(first); correct=false, parameters=parameters
        )
        @test second == repeated
        @test second.prior_mastery == first.predicted_mastery_after_learning
    end
end
