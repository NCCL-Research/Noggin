using Test
using Printf

include("bkt_sensitivity.jl")

@testset "BKT sensitivity experiment" begin
    rows = sensitivity_rows()
    @test length(rows) == length(BKT_SCENARIOS) * length(BKT_LEARNING_RATES)

    for (_, responses) in BKT_SCENARIOS
        estimates = [final_mastery(responses; p_learn=rate) for rate in BKT_LEARNING_RATES]
        @test issorted(estimates)
    end

    fixture_path = joinpath(@__DIR__, "..", "results", "bkt_learning_rate_sensitivity_reference.csv")
    lines = readlines(fixture_path)
    @test length(lines) == length(rows) + 1
    for (row, line) in zip(rows, lines[2:end])
        fields = split(strip(line), ',')
        @test row.scenario == fields[1]
        @test row.p_learn == fields[2]
        @test row.observations == fields[3]
        @test isapprox(parse(Float64, row.final_mastery), parse(Float64, fields[4]); atol=1e-12, rtol=1e-12)
    end

    output_path = tempname()
    write_sensitivity_results(output_path)
    @test isfile(output_path)
    @test length(readlines(output_path)) == length(rows) + 1
    rm(output_path; force=true)
end
