import json


def reply(answer: str, sources: list[int], found: bool = True) -> str:
    return json.dumps({"found": found, "answer": answer, "source_numbers": sources})


def test_answers_with_the_source_used(client, upload, fake_gemini):
    upload("Annual leave is 14 days", "Laptops are replaced")
    fake_gemini.will_reply(reply("14 days", [1]))

    body = client.post("/ask", json={"question": "annual leave days"}).json()

    assert (body["answer"], body["found"]) == ("14 days", True)
    assert [source["page_number"] for source in body["sources"]] == [1]
    [prompt] = fake_gemini.prompts
    assert "[Source 1] sample, page 1\nAnnual leave is 14 days" in prompt
    assert "Question: annual leave days" in prompt


def test_says_when_the_answer_is_not_in_the_documents(client, upload, fake_gemini):
    upload("Annual leave is 14 days")
    fake_gemini.will_reply(reply("Not in the documents", [1], found=False))

    body = client.post("/ask", json={"question": "Who is the CEO?"}).json()

    assert body == {"answer": "Not in the documents", "found": False, "sources": []}


def test_rejects_an_answer_with_an_invented_source(client, upload, fake_gemini):
    upload("Annual leave is 14 days")
    fake_gemini.will_reply(reply("Made up", [7]))

    body = client.post("/ask", json={"question": "leave?"}).json()

    assert body["found"] is False
    assert "Made up" not in body["answer"]


def test_does_not_call_the_model_when_nothing_is_indexed(client, fake_gemini):
    body = client.post("/ask", json={"question": "anything"}).json()

    assert body["found"] is False
    assert fake_gemini.prompts == []


def test_unusable_model_reply_is_503(client, upload, fake_gemini):
    upload("Annual leave is 14 days")
    fake_gemini.will_reply('{"found": tr')

    assert client.post("/ask", json={"question": "leave?"}).status_code == 503
