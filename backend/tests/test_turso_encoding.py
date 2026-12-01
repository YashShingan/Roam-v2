import math
from turso import _encode_arg


def test_turso_hrana_integer_encoding():
    assert _encode_arg(None) == {"type": "null"}
    assert _encode_arg(True) == {"type": "integer", "value": "1"}
    assert _encode_arg(False) == {"type": "integer", "value": "0"}
    assert _encode_arg(5000) == {"type": "integer", "value": "5000"}
    assert isinstance(_encode_arg(5000)["value"], str)
    assert _encode_arg(18.52) == {"type": "float", "value": 18.52}
    assert _encode_arg(math.nan) == {"type": "null"}
    assert _encode_arg("Pune") == {"type": "text", "value": "Pune"}
