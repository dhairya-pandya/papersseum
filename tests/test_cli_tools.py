from pathlib import Path

import pytest

from papersseum.cli import main

EXAMPLE = str(Path(__file__).resolve().parents[1] / "examples" / "my_agent.py")


@pytest.fixture(scope="module")
def replay(tmp_path_factory):
    path = tmp_path_factory.mktemp("r") / "r.jsonl.gz"
    assert main(["play", EXAMPLE, "--seed", "3", "--save-replay", str(path)]) == 0
    return str(path)


def test_replay_at_opening_frame(replay, capsys):
    assert main(["replay", replay, "--at", "0"]) == 0
    out = capsys.readouterr().out
    assert "decision 0" in out
    assert out.count("slot") >= 5


def test_replay_at_past_the_end(replay, capsys):
    assert main(["replay", replay, "--at", "999999"]) == 0
    assert "past the end; showing the last frame" in capsys.readouterr().out


def test_replay_at_negative(replay, capsys):
    assert main(["replay", replay, "--at", "-1"]) == 2
    assert "--at must be 0 or more" in capsys.readouterr().err


def test_validate_strict_mentions_its_limits(capsys):
    code = main(["validate", EXAMPLE, "--strict", "--decisions", "50"])
    out = capsys.readouterr().out
    assert "closer to the server, not identical" in out
    assert code in (0, 1)


def test_validate_strict_fails_on_a_warning(monkeypatch, capsys):
    import papersseum.sandbox as sandbox
    real = sandbox.validate_sandboxed

    def with_warning(*a, **k):
        res = real(*a, **k)
        res["warnings"] = ["reset() took 1.8 s"]
        return res

    monkeypatch.setattr(sandbox, "validate_sandboxed", with_warning)
    assert main(["validate", EXAMPLE, "--strict", "--decisions", "50"]) == 1
    assert "strict: warning treated as failure" in capsys.readouterr().out
