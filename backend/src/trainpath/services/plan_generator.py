"""Template-based plan generator.

Scales a pre-baked Ironman 70.3 structure by weeks_available.
"""

from datetime import date, timedelta

from sqlmodel import Session

from trainpath.models import (
    Discipline,
    Event,
    GenerationSource,
    Phase,
    Plan,
    PlannedSession,
    Week,
)


_SESSION_DESCRIPTIONS: dict[str, str] = {
    "z2_run": (
        "Easy run at Zone 2 intensity — conversational pace throughout. "
        "If you can't hold a full sentence, slow down. Focus on running form: relaxed shoulders, "
        "midfoot strike, cadence ~170-180 spm. This builds your aerobic engine without accumulating fatigue."
    ),
    "z2_bike": (
        "Easy ride at Zone 2 (60-70% HRmax). Smooth, circular pedal stroke. "
        "Focus on breathing steadily and staying relaxed. "
        "If you have a power meter, target 55-65% FTP. Great for aerobic base building."
    ),
    "tempo_bike": (
        "Sustained tempo effort (Zone 3-4, ~75-85% HRmax). Hold a hard but controlled pace — "
        "breathing is laboured but rhythmic. Builds lactate threshold. "
        "Warm up 10 min easy, hold tempo for the middle block, cool down 5-10 min."
    ),
    "technique_swim": (
        "Swim technique session — quality over distance. Begin with 200m easy warm-up. "
        "Drill focus: catch and early vertical forearm, bilateral breathing every 3-5 strokes, "
        "long body line with hips near the surface. Use fins or a pull buoy if needed. "
        "If you're new to swimming, take extra time with each drill before moving on."
    ),
    "intervals_swim": (
        "Swim interval set targeting speed and threshold. After 300m warm-up, complete "
        "the main set with hard 25-50m efforts and controlled rest intervals. "
        "Focus on maintaining stroke form even when tired — that's when the gains happen. "
        "Target heart rate: 85-95% HRmax on efforts."
    ),
    "brick": (
        "Bike-to-run brick session. The first few minutes of the run will feel uncomfortable — "
        "legs heavy and stride choppy. That is normal and exactly what this session trains. "
        "Keep run turnover high (~180 spm) rather than trying to push pace. "
        "Practice your race transition: shoes off, helmet off, running shoes on, go."
    ),
    "gym": (
        "Strength training. Focus on controlled, full range-of-motion movement — "
        "3 sets of 8-12 reps per exercise. Rest 90 seconds between sets. "
        "Key lifts: squat or deadlift pattern, hip hinge, push, pull, and core anti-rotation. "
        "Stop 1-2 reps short of failure to avoid excessive soreness that bleeds into training."
    ),
}


def _distribute_sessions(
    week_num: int,
    start_date: date,
    disciplines: list[Discipline],
) -> list[dict]:
    """Return a list of session dicts for a given week."""
    sessions = []
    day = start_date

    # Simplified weekly template
    # Foundation / Build / Peak structure
    if week_num <= 6:
        # Foundation
        templates = [
            {"title": "Gym — Full Body", "type": "gym", "dur": 3600},
            {"title": "Easy Run — Zone 2", "type": "z2_run", "dur": 1800},
            {"title": "Bike — Zone 2", "type": "z2_bike", "dur": 3600},
            {"title": "Swim — Technique", "type": "technique_swim", "dur": 2100},
            {"title": "Gym — Upper + Core", "type": "gym", "dur": 2700},
            {"title": "Brick — Bike/Run", "type": "brick", "dur": 3600},
            {"title": "Rest", "type": "rest", "dur": 0},
        ]
    elif week_num <= 14:
        # Build
        templates = [
            {"title": "Gym — Power", "type": "gym", "dur": 2700},
            {"title": "Swim — Intervals", "type": "intervals_swim", "dur": 3300},
            {"title": "Bike — Tempo", "type": "tempo_bike", "dur": 5400},
            {"title": "Open Water Swim + Run", "type": "brick", "dur": 5400},
            {"title": "Gym — Upper/Pull", "type": "gym", "dur": 2700},
            {"title": "Brick — Long", "type": "brick", "dur": 7200},
            {"title": "Long Run", "type": "z2_run", "dur": 5400},
        ]
    elif week_num <= 22:
        # Peak
        templates = [
            {"title": "Gym — Maintenance", "type": "gym", "dur": 1800},
            {"title": "Swim — Race pace", "type": "intervals_swim", "dur": 3600},
            {"title": "Bike — Steady", "type": "tempo_bike", "dur": 9000},
            {"title": "Open Water + Intervals", "type": "brick", "dur": 6000},
            {"title": "Rest", "type": "rest", "dur": 0},
            {"title": "Big Brick", "type": "brick", "dur": 10800},
            {"title": "Long Run", "type": "z2_run", "dur": 5400},
        ]
    else:
        # Taper
        templates = [
            {"title": "Easy Swim", "type": "technique_swim", "dur": 1800},
            {"title": "Easy Bike", "type": "z2_bike", "dur": 3600},
            {"title": "Easy Run", "type": "z2_run", "dur": 1800},
            {"title": "Rest", "type": "rest", "dur": 0},
            {"title": "Rest", "type": "rest", "dur": 0},
            {"title": "Short Brick", "type": "brick", "dur": 1800},
            {"title": "Rest", "type": "rest", "dur": 0},
        ]

    for tmpl in templates:
        if tmpl["type"] == "rest":
            day += timedelta(days=1)
            continue
        disc = next(
            (d for d in disciplines if tmpl["type"].endswith(d.name.lower())),
            None,
        )
        sessions.append(
            {
                "scheduled_date": day,
                "session_type": tmpl["type"],
                "title": tmpl["title"],
                "description": _SESSION_DESCRIPTIONS.get(tmpl["type"], ""),
                "target_duration_sec": tmpl["dur"],
                "discipline_id": disc.id if disc else None,
            }
        )
        day += timedelta(days=1)

    return sessions


def generate_plan(
    session: Session,
    event: Event,
    disciplines: list[Discipline],
    constraints: dict,
) -> Plan:
    """Generate a template-based plan for the given event."""
    weeks_available = (event.event_date - date.today()).days // 7
    if weeks_available < 4:
        weeks_available = 4

    # Scaling rules from spec §12.7
    taper = min(6, max(3, round(weeks_available * 0.18)))
    remaining = weeks_available - taper
    foundation = round(remaining * 0.30)
    build = round(remaining * 0.35)
    peak = remaining - foundation - build

    plan = Plan(
        event_id=event.id,
        generation_source=GenerationSource.TEMPLATE,
        user_constraints=str(constraints),
        is_active=True,
    )
    session.add(plan)
    session.flush()  # get plan.id

    phase_defs = [
        ("Foundation", 1, foundation, "Base fitness, technique, quit smoking"),
        ("Build", foundation + 1, foundation + build, "Longer everything, open water"),
        ("Peak", foundation + build + 1, foundation + build + peak, "Race distances, simulation"),
        ("Taper", foundation + build + peak + 1, weeks_available, "Rest, sharpen, race"),
    ]

    phases = []
    for name, start, end, focus in phase_defs:
        if start > end:
            continue
        phase = Phase(
            plan_id=plan.id,
            name=name,
            order=len(phases) + 1,
            start_week=start,
            end_week=end,
            focus=focus,
            target_volume_hours=7.0,
        )
        session.add(phase)
        phases.append(phase)

    session.flush()

    for week_num in range(1, weeks_available + 1):
        phase = next(
            (p for p in phases if p.start_week <= week_num <= p.end_week),
            phases[-1] if phases else None,
        )
        is_recovery = week_num % 4 == 0 and week_num < weeks_available - taper
        start = date.today() + timedelta(weeks=week_num - 1)

        week = Week(
            plan_id=plan.id,
            phase_id=phase.id if phase else None,
            week_number=week_num,
            start_date=start,
            is_recovery=is_recovery,
            target_volume_hours=7.0 * (0.65 if is_recovery else 1.0),
        )
        session.add(week)
        session.flush()

        for s in _distribute_sessions(week_num, start, disciplines):
            session.add(
                PlannedSession(
                    week_id=week.id,
                    plan_id=plan.id,
                    **s,
                )
            )

    session.commit()
    session.refresh(plan)
    return plan
