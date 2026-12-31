def preflight(client, origin: str):
    return client.options(
        "/documents",
        headers={
            "Origin": origin,
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type",
        },
    )


def test_the_frontend_may_call_the_api(client):
    response = preflight(client, "http://localhost:3000")

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == "http://localhost:3000"


def test_other_sites_may_not(client):
    response = preflight(client, "https://evil.example")

    assert "access-control-allow-origin" not in response.headers
