import pytest
import hmac
import hashlib
import json
from httpx import AsyncClient

@pytest.mark.asyncio
async def test_webhook_rejects_invalid_signature(client: AsyncClient):
    response = await client.post(
        "/webhooks/github",
        json={"action": "opened"},
        headers={"X-Hub-Signature-256": "sha256=invalid", "X-GitHub-Event": "pull_request"},
    )
    assert response.status_code == 403

@pytest.mark.asyncio
async def test_webhook_accepts_ping(client: AsyncClient):
    payload = json.dumps({"zen": "Keep it logically awesome."}).encode()
    secret = "test"
    sig = "sha256=" + hmac.new(secret.encode(), payload, hashlib.sha256).hexdigest()
    response = await client.post(
        "/webhooks/github",
        content=payload,
        headers={"X-Hub-Signature-256": sig, "X-GitHub-Event": "ping"},
    )
    assert response.status_code == 200

@pytest.mark.asyncio
async def test_health_endpoint(client: AsyncClient):
    response = await client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"