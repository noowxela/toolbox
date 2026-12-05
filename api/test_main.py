import pymupdf
import pytest
from fastapi.testclient import TestClient

import main

client = TestClient(main.app)


def make_pdf(text: str = "Hello toolbox", password: str | None = None) -> bytes:
    document = pymupdf.open()
    document.new_page().insert_text((72, 72), text)
    if password:
        data = document.tobytes(
            encryption=pymupdf.PDF_ENCRYPT_AES_256, user_pw=password, owner_pw=password
        )
    else:
        data = document.tobytes()
    document.close()
    return data


def post(data: bytes, name: str = "a.pdf"):
    return client.post("/tools/pdf-to-md/convert", files={"file": (name, data, "application/pdf")})


def test_health():
    assert client.get("/health").json() == {"ok": True}


def test_tools_list_has_pdf_as_the_only_api_tool():
    tools = client.get("/tools").json()["tools"]
    assert [t["id"] for t in tools if t["runs"] == "api"] == ["pdf-to-md"]
    assert all(t["runs"] in {"api", "browser"} for t in tools)
    assert len({t["id"] for t in tools}) == len(tools)


def test_pdf_with_text_returns_markdown():
    response = post(make_pdf("Hello toolbox"))
    assert response.status_code == 200
    assert "Hello toolbox" in response.json()["markdown"]


def test_non_pdf_is_rejected():
    response = post(b"not a pdf", "a.txt")
    assert response.status_code == 400
    assert response.json()["detail"] == "Only PDF files are accepted."


def test_file_over_15_mb_is_rejected():
    response = post(b"%PDF" + b"0" * main.MAX_BYTES)
    assert response.status_code == 413


def test_unreadable_pdf_is_rejected():
    assert post(b"%PDF-garbage").status_code == 422


def test_password_protected_pdf_is_rejected():
    response = post(make_pdf(password="secret"))
    assert response.status_code == 422
    assert "password" in response.json()["detail"].lower()


def test_cors_allows_local_dev_and_configured_origins(monkeypatch):
    assert "http://127.0.0.1:5173" in main.allowed_origins()
    monkeypatch.setenv("ALLOWED_ORIGINS", "https://noowxela.github.io, https://x.example")
    origins = main.allowed_origins()
    assert "https://noowxela.github.io" in origins
    assert "https://x.example" in origins


def test_cors_preflight_for_local_origin():
    response = client.options(
        "/tools/pdf-to-md/convert",
        headers={"Origin": "http://127.0.0.1:5173", "Access-Control-Request-Method": "POST"},
    )
    assert response.headers["access-control-allow-origin"] == "http://127.0.0.1:5173"


@pytest.mark.parametrize("origin", ["https://evil.example"])
def test_cors_refuses_unknown_origin(origin):
    response = client.options(
        "/tools/pdf-to-md/convert",
        headers={"Origin": origin, "Access-Control-Request-Method": "POST"},
    )
    assert "access-control-allow-origin" not in response.headers
