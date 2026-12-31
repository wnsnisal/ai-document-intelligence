import json

import pytest

from app.models import Conversation
from app.services import answering
from app.services import conversation as conversation_service
from tests.test_ask import reply


def rewritten(question: str) -> str:
    return json.dumps({"question": question})


@pytest.fixture
def ask(client, upload):
    """Upload a document, start a conversation about it, and return a way to ask."""
    upload("Annual leave is 14 days", "Laptops are replaced")
    client.post("/conversations", json={"document_id": 1})

    def _ask(question: str):
        return client.post("/conversations/1/messages", json={"question": question})

    return _ask


def test_first_question_is_saved_and_becomes_the_title(client, ask, fake_gemini):
    fake_gemini.will_reply(reply("14 days", [1]))

    response = ask("How long is annual leave?")

    assert response.status_code == 201
    assert response.json()["role"] == "assistant"
    messages = client.get("/conversations/1/messages").json()
    assert [(message["role"], message["content"]) for message in messages] == [
        ("user", "How long is annual leave?"),
        ("assistant", "14 days"),
    ]
    assert messages[1]["sources"][0]["page_number"] == 1
    assert client.get("/conversations/1").json()["title"] == "How long is annual leave?"
    assert len(fake_gemini.prompts) == 1  # nothing to rewrite yet


def test_follow_up_is_rewritten_before_the_search(client, ask, fake_gemini):
    fake_gemini.will_reply(
        reply("14 days", [1]), rewritten("Can annual leave move?"), reply("No", [1])
    )
    ask("How long is annual leave?")

    assert ask("Can it move?").json()["content"] == "No"

    rewrite_prompt, answer_prompt = fake_gemini.prompts[1:]
    assert "user: How long is annual leave?\nassistant: 14 days" in rewrite_prompt
    assert "Question: Can annual leave move?" in answer_prompt
    assert fake_gemini.embedded[-1].endswith("query: Can annual leave move?")
    # The chat shows what the user typed, not the rewritten question.
    saved = client.get("/conversations/1/messages").json()[2]
    assert saved["content"] == "Can it move?"


def test_only_recent_messages_are_sent(ask, fake_gemini):
    fake_gemini.will_reply(reply("answer 0", [1]))
    ask("question 0")
    for number in range(1, 6):
        fake_gemini.will_reply(rewritten("leave"), reply(f"answer {number}", [1]))
        ask(f"question {number}")

    last_rewrite = fake_gemini.prompts[-2]
    assert "question 1" not in last_rewrite
    assert "question 2" in last_rewrite


def test_nothing_is_saved_when_gemini_fails(client, ask, fake_gemini):
    fake_gemini.will_fail(429)

    assert ask("How long is annual leave?").status_code == 503
    assert client.get("/conversations/1/messages").json() == []


def test_uses_only_its_own_document(client, ask, upload, fake_gemini):
    upload("Annual leave is 99 days")
    fake_gemini.will_reply(reply("14 days", [1]))

    ask("annual leave days")

    assert "99 days" not in fake_gemini.prompts[-1]


def test_conversation_deleted_while_answering(client, ask, db, monkeypatch):
    original = answering.answer_question

    def delete_then_answer(session, question, document_id):
        client.delete("/conversations/1")
        return original(session, "unused", document_id=99)

    monkeypatch.setattr(answering, "answer_question", delete_then_answer)
    conversation = db.get(Conversation, 1)

    with pytest.raises(conversation_service.ConversationNotFoundError):
        conversation_service.send_message(db, conversation, "question")


def test_most_recently_used_conversation_is_first(client, ask, fake_gemini):
    client.post("/conversations", json={})
    assert [item["id"] for item in client.get("/conversations").json()] == [2, 1]

    fake_gemini.will_reply(reply("14 days", [1]))
    ask("annual leave")

    assert [item["id"] for item in client.get("/conversations").json()] == [1, 2]


def test_delete(client, ask, fake_gemini):
    fake_gemini.will_reply(reply("14 days", [1]))
    ask("annual leave")

    assert client.delete("/conversations/1").status_code == 204
    assert client.get("/conversations/1").status_code == 404
    assert client.get("/conversations/1/messages").status_code == 404


def test_deleting_a_document_deletes_its_conversations(client, ask):
    client.delete("/documents/1")

    assert client.get("/conversations").json() == []


def test_unknown_document_is_404(client):
    response = client.post("/conversations", json={"document_id": 99})

    assert response.status_code == 404


def test_blank_question_is_rejected(ask):
    assert ask("   ").status_code == 422
