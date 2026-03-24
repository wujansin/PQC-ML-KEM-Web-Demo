from flask import Flask, jsonify, render_template, request

try:
    from pqcrypto.kem import ml_kem_1024, ml_kem_512, ml_kem_768
except ImportError:
    ml_kem_512 = None
    ml_kem_768 = None
    ml_kem_1024 = None


app = Flask(__name__)

MODE_IMPL = {
    "ML-KEM-512": ml_kem_512,
    "ML-KEM-768": ml_kem_768,
    "ML-KEM-1024": ml_kem_1024,
}


def _resolve_mode_impl(requested_mode: str):
    impl = MODE_IMPL.get(requested_mode)
    if impl is None:
        raise ValueError("Unsupported mode")
    return impl


def _parse_hex_bytes(value: str, field_name: str) -> bytes:
    if not isinstance(value, str) or not value:
        raise ValueError(f"{field_name} is required")
    try:
        return bytes.fromhex(value)
    except ValueError as err:
        raise ValueError(f"{field_name} must be valid hex") from err


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/generate-key", methods=["POST"])
def generate_key():
    if ml_kem_512 is None:
        return jsonify(
            {"error": "Missing dependency: pqcrypto. Please install with `pip install pqcrypto`."}
        ), 500

    payload = request.get_json(silent=True) or {}
    mode = payload.get("mode", "")

    try:
        kem_impl = _resolve_mode_impl(mode)
        public_key, secret_key = kem_impl.generate_keypair()
    except ValueError as err:
        return jsonify({"error": str(err)}), 400
    except Exception as err:  # pragma: no cover
        return jsonify({"error": f"Key generation failed: {err}"}), 500

    return jsonify(
        {
            "requested_mode": mode,
            "used_mode": mode,
            "public_key_hex": public_key.hex(),
            "secret_key_hex": secret_key.hex(),
        }
    )


@app.route("/api/encapsulate", methods=["POST"])
def encapsulate():
    if ml_kem_512 is None:
        return jsonify(
            {"error": "Missing dependency: pqcrypto. Please install with `pip install pqcrypto`."}
        ), 500

    payload = request.get_json(silent=True) or {}
    mode = payload.get("mode", "")
    public_key_hex = payload.get("public_key_hex", "")

    try:
        kem_impl = _resolve_mode_impl(mode)
        public_key = _parse_hex_bytes(public_key_hex, "public_key_hex")
        ciphertext, shared_secret = kem_impl.encrypt(public_key)
    except ValueError as err:
        return jsonify({"error": str(err)}), 400
    except Exception as err:  # pragma: no cover
        return jsonify({"error": f"Encapsulation failed: {err}"}), 500

    return jsonify(
        {
            "requested_mode": mode,
            "used_mode": mode,
            "ciphertext_hex": ciphertext.hex(),
            "shared_secret_hex": shared_secret.hex(),
        }
    )


@app.route("/api/decapsulate", methods=["POST"])
def decapsulate():
    if ml_kem_512 is None:
        return jsonify(
            {"error": "Missing dependency: pqcrypto. Please install with `pip install pqcrypto`."}
        ), 500

    payload = request.get_json(silent=True) or {}
    mode = payload.get("mode", "")
    secret_key_hex = payload.get("secret_key_hex", "")
    ciphertext_hex = payload.get("ciphertext_hex", "")

    try:
        kem_impl = _resolve_mode_impl(mode)
        secret_key = _parse_hex_bytes(secret_key_hex, "secret_key_hex")
        ciphertext = _parse_hex_bytes(ciphertext_hex, "ciphertext_hex")
        shared_secret = kem_impl.decrypt(secret_key, ciphertext)
    except ValueError as err:
        return jsonify({"error": str(err)}), 400
    except Exception as err:  # pragma: no cover
        return jsonify({"error": f"Decapsulation failed: {err}"}), 500

    return jsonify(
        {
            "requested_mode": mode,
            "used_mode": mode,
            "shared_secret_hex": shared_secret.hex(),
        }
    )


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
