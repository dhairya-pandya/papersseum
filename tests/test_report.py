import functools

import papersseum
from papersseum.agents import BASELINES
from papersseum.match import replay_match, run_match
from papersseum.report import match_report

HASH_BEFORE = papersseum.ENGINE_HASH


@functools.lru_cache(maxsize=None)
def _match(seed=7):
    agents = [BASELINES[n]() for n in ("greedy", "safe_expander", "hunter", "random", "greedy")]
    return run_match(seed, agents)


def test_shape_and_ranges():
    m = _match()
    r = match_report(m["seed"], m["action_log"])
    assert r["decisions"] == len(m["action_log"])
    assert [s["slot"] for s in r["seats"]] == [0, 1, 2, 3, 4]
    for s in r["seats"]:
        assert len(s["curve"]) == 60
        assert all(0.0 <= c <= 1.0 for c in s["curve"])
        assert s["peak_coverage"] >= s["final_coverage"]


def test_final_coverage_matches_the_engine():
    m = _match()
    r = match_report(m["seed"], m["action_log"])
    scores = {s["pid"]: s for s in replay_match(m["seed"], m["action_log"])["scores"]}
    for s in r["seats"]:
        assert abs(s["final_coverage"] * 100 - scores[s["slot"]]["coverage"]) < 1e-9


def test_deaths_match_the_engine_and_kills_pair_up():
    m = _match()
    r = match_report(m["seed"], m["action_log"])
    scores = {s["pid"]: s for s in replay_match(m["seed"], m["action_log"])["scores"]}
    for s in r["seats"]:
        assert len(s["deaths"]) == scores[s["slot"]]["deaths"]
    kills = sorted((k["decision"], k["victim"]) for s in r["seats"] for k in s["kills"])
    killed = sorted((d["decision"], s["slot"]) for s in r["seats"] for d in s["deaths"] if d["killer"] is not None)
    assert kills == killed


def test_both_kill_paths_are_recorded():
    import papersseum.death as death
    import papersseum.engine as engine
    from papersseum.engine import Engine
    from papersseum.report import _recording_kills

    st = Engine(7).state
    st.players[0].trail_cells = [(5, 5)]
    st.players[1].trail_cells = [(5, 5)]
    st.area[0] = st.area[1] - 1
    events = []
    with _recording_kills(events):
        death.resolve_headon(st, {0: (5, 6), 1: (5, 6)})
        engine.kill(st, 2, killer=3)
    assert events == [(0, 1), (2, 3)]


def test_mutual_head_on_has_no_killer():
    import papersseum.death as death
    from papersseum.engine import Engine
    from papersseum.report import _recording_kills

    st = Engine(7).state
    st.players[0].trail_cells = [(5, 5)]
    st.players[1].trail_cells = [(5, 5)]
    st.area[0] = st.area[1]
    events = []
    with _recording_kills(events):
        death.resolve_headon(st, {0: (5, 6), 1: (5, 6)})
    assert sorted(events) == [(0, None), (1, None)]


def test_engine_is_restored_after_an_error():
    import papersseum.death as death
    import papersseum.engine as engine
    original_engine, original_death = engine.kill, death.kill
    try:
        match_report(7, [[0]])
    except Exception:
        pass
    assert engine.kill is original_engine
    assert death.kill is original_death


def test_short_logs_and_custom_points():
    r = match_report(7, [[0, 0, 0, 0, 0]] * 3, points=10)
    assert all(len(s["curve"]) == 10 for s in r["seats"])


def test_engine_hash_unchanged():
    assert papersseum.ENGINE_HASH == HASH_BEFORE
