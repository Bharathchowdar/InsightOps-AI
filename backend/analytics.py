from collections import defaultdict


def build_analytics(projects):
    total = len(projects)

    delayed = [
        p for p in projects
        if p["status"] == "Delayed"
        or p["days_overdue"] > 0
    ]

    high_risk = [
        p for p in projects
        if p["priority"] == "High"
    ]

    open_tickets = sum(
        p["open_tickets"] for p in projects
    )

    team_stats = defaultdict(lambda: {
        "total": 0,
        "delayed": 0,
        "tickets": 0
    })

    delayed_ids = {p["id"] for p in delayed}

    for p in projects:
        team = team_stats[p["team"]]
        team["total"] += 1
        team["tickets"] += p["open_tickets"]

        if p["id"] in delayed_ids:
            team["delayed"] += 1

    chart_data = [
        {"team": team, **values}
        for team, values in sorted(team_stats.items())
    ]

    alerts = []

    for team in chart_data:
        if team["delayed"] > 0:
            alerts.append({
                "title": f'{team["team"]}: delayed projects',
                "description": (
                    f'{team["delayed"]} of '
                    f'{team["total"]} projects are delayed.'
                ),
                "severity": (
                    "High" if team["delayed"] >= 2
                    else "Medium"
                )
            })

    delay_rate = round(
        len(delayed) / total * 100, 1
    ) if total else 0

    return {
        "total_projects": total,
        "delayed_projects": len(delayed),
        "high_risk_projects": len(high_risk),
        "open_tickets": open_tickets,
        "delay_rate": delay_rate,
        "teams": chart_data,
        "alerts": alerts,
        "data_source": "SQLite database"
    }