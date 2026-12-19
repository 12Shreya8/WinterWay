"""Pure-Python PDF 1.4 generator for WinterWay Trip & Safety Compliance Reports (zero external dependencies)."""

from __future__ import annotations

from typing import Any


def _escape_pdf_text(text: str) -> str:
    safe = (
        text.replace("→", "->")
        .replace("°", " deg ")
        .replace("–", "-")
        .replace("—", "-")
        .replace("•", "*")
    )
    ascii_safe = safe.encode("latin-1", "replace").decode("latin-1")
    return ascii_safe.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


def _wrap_line(text: str, width: int = 86) -> list[str]:
    words = text.split()
    if not words:
        return [""]
    lines: list[str] = []
    cur = words[0]
    for w in words[1:]:
        if len(cur) + 1 + len(w) <= width:
            cur += " " + w
        else:
            lines.append(cur)
            cur = w
    lines.append(cur)
    return lines


def generate_trip_safety_pdf(assessment: dict[str, Any]) -> bytes:
    """Build a valid multi-line PDF report summarizing route risk, vehicle, segments, and cold-chain."""
    origin = assessment.get("origin", {}).get("name", "Origin")
    dest = assessment.get("destination", {}).get("name", "Destination")
    wx = assessment.get("summary_weather", {})
    veh = assessment.get("vehicle_used", {})
    bd = assessment.get("weighted_breakdown", {})

    rows: list[tuple[str, int, bool]] = [
        ("WinterWay - Intelligent Winter Travel & Safety Report", 15, True),
        (f"Route: {origin} -> {dest} | Date: {assessment.get('travel_date', '-')}", 10, False),
        (
            f"Distance: {assessment.get('distance_km', 0)} km | Est. Duration: {assessment.get('duration_min', 0)} min | Mode: {str(assessment.get('assessment_mode', 'combined')).title()}",
            10,
            False,
        ),
        ("", 8, False),
        (
            f"Overall Risk Score: {assessment.get('overall_risk_score', 0)} / 100 ({assessment.get('risk_category', '-')})",
            12,
            True,
        ),
        (f"ML Road-Weather Classification: {wx.get('ml_classification', '-')}", 10, False),
        (
            f"Data Confidence: {assessment.get('data_confidence', '-')} ({assessment.get('confidence_reason', '-')})",
            9,
            False,
        ),
        (
            f"Weighted Factors -> Weather: {bd.get('weather_risk', 0)}, Road/Terrain: {bd.get('route_risk', 0)}, Vehicle: {bd.get('vehicle_risk', 0)}, Community: {bd.get('community_risk', 0)}",
            9,
            False,
        ),
        ("", 6, False),
        ("Vehicle Compatibility", 11, True),
        (
            f"{veh.get('name', 'Vehicle')} ({veh.get('vehicle_type', '-')}) | Tyres: {veh.get('tyre_type', '-')} ({veh.get('tyre_condition', 0)}%) | Status: {assessment.get('vehicle_compatibility', '-')}",
            9,
            False,
        ),
        (f"Note: {assessment.get('vehicle_note', '-')}", 9, False),
        ("", 6, False),
        ("Route Segment Breakdown", 11, True),
    ]

    for seg in assessment.get("segments", [])[:6]:
        rows.append(
            (
                f"Seg {seg['segment_index']}: {seg['risk_category']} ({seg['risk_score']}/100) | Temp {seg['temperature_c']}C, Vis {seg['visibility_m']}m, Snow {seg['snowfall_cm']}cm | {seg['ml_condition']}",
                8,
                False,
            )
        )

    cold = assessment.get("cold_chain")
    if cold:
        rows.append(("", 6, False))
        rows.append(("Cold-Chain Cargo Spoilage Scorecard", 11, True))
        rows.append(
            (
                f"Cargo: {cold['cargo_preset']} ({cold['target_range']}) | Insulation: {cold['insulation_type']} | Spoilage Risk: {cold['spoilage_risk_score']}/100 ({cold['spoilage_category']})",
                9,
                False,
            )
        )
        rows.append((f"Thermal Status: {cold['temp_breach_summary']} | Est. Delay: +{cold['estimated_delay_min']} min", 9, False))

    rows.append(("", 6, False))
    rows.append(("Personalized Safety Recommendations", 11, True))
    for tip in assessment.get("recommendations", {}).get("items", [])[:6]:
        for wrapped in _wrap_line(f"- {tip}", 88):
            rows.append((wrapped, 9, False))

    # Build PDF content stream
    commands: list[str] = ["BT"]
    y = 755
    for text, size, bold in rows:
        if y < 50:
            break
        if not text:
            y -= 8
            continue
        font = "/F2" if bold else "/F1"
        commands.append(f"{font} {size} Tf")
        commands.append(f"1 0 0 1 45 {y} Tm")
        commands.append(f"({_escape_pdf_text(text)}) Tj")
        y -= size + 5
    commands.append("ET")
    stream_bytes = "\n".join(commands).encode("latin-1")

    objects: list[bytes] = [
        b"1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n",
        b"2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n",
        (
            b"3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] "
            b"/Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >> endobj\n"
        ),
        b"4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n",
        b"5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >> endobj\n",
        (
            f"6 0 obj << /Length {len(stream_bytes)} >>\nstream\n".encode("latin-1")
            + stream_bytes
            + b"\nendstream\nendobj\n"
        ),
    ]

    pdf_parts = [b"%PDF-1.4\n"]
    offsets = [0]
    pos = len(pdf_parts[0])
    for obj in objects:
        offsets.append(pos)
        pdf_parts.append(obj)
        pos += len(obj)

    xref_pos = pos
    xref_lines = [f"xref\n0 {len(objects) + 1}\n0000000000 65535 f \n".encode("latin-1")]
    for off in offsets[1:]:
        xref_lines.append(f"{off:010d} 00000 n \n".encode("latin-1"))

    trailer = (
        f"trailer << /Size {len(objects) + 1} /Root 1 0 R >>\nstartxref\n{xref_pos}\n%%EOF\n"
    ).encode("latin-1")

    return b"".join(pdf_parts + xref_lines + [trailer])
