import json
import os
import urllib.request

from analytics import build_analytics


def investigate(question, projects):
    stats = build_analytics(projects)

    if not projects:
        return {
            "answer": "No project records are available.",
            "recommendations": [],
            "mode": "Rules-based analysis"
        }

    teams = sorted(
        stats["teams"],
        key=lambda t: t["delayed"],
        reverse=True
    )

    answer = (
        f'There are {stats["total_projects"]} projects. '
        f'{stats["delayed_projects"]} are delayed '
        f'({stats["delay_rate"]}%). '
        f'There are {stats["open_tickets"]} open tickets '
        f'and {stats["high_risk_projects"]} high-risk projects.'
    )

    if teams and teams[0]["delayed"] > 0:
        answer += (
            f' The team with the most delayed projects is '
            f'{teams[0]["team"]} with '
            f'{teams[0]["delayed"]} delayed projects.'
        )

    answer += (
        " These figures indicate where to investigate, "
        "but do not prove what caused the delays."
    )

    recommendations = [
        "Review delayed projects and their owners.",
        "Investigate unresolved tickets.",
        "Check testing and dependency bottlenecks.",
        "Prioritise high-risk projects."
    ]

    result = {
        "answer": answer,
        "recommendations": recommendations,
        "mode": "Rules-based analysis"
    }

    model = os.getenv("OLLAMA_MODEL", "").strip()

    if not model:
        return result

    prompt = f"""
You are a business project analyst.
Answer only using the verified business metrics below.
Do not invent facts or claim that correlation proves causation.

Question: {question}

Metrics:
{json.dumps(stats)}

Give a clear explanation and practical suggestions.
"""

    try:
        payload = json.dumps({
            "model": model,
            "prompt": prompt,
            "stream": False
        }).encode("utf-8")

        request = urllib.request.Request(
            "http://127.0.0.1:11434/api/generate",
            data=payload,
            headers={"Content-Type": "application/json"},
            method="POST"
        )

        with urllib.request.urlopen(
            request, timeout=45
        ) as response:
            output = json.load(response)

        generated = output.get("response", "").strip()

        if generated:
            result["answer"] = generated
            result["mode"] = f"Ollama ({model})"

    except Exception:
        result["mode"] = "Rules-based analysis (Ollama unavailable)"

    return result