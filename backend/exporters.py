"""Session-scoped PDF and Excel (.xlsx) report exporters."""

from __future__ import annotations

import io
import os
from typing import Any, Dict, List

import openpyxl
from openpyxl.styles import Alignment, Font, PatternFill
from fpdf import FPDF
from fpdf.enums import XPos, YPos

DEJAVU_PATHS = [
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
]


def _latin1_safe(text: Any) -> str:
    s = str(text)
    replacements = {
        "→": "->",
        "↔": "<->",
        "≥": ">=",
        "≤": "<=",
        "Δ": "Delta ",
        "²": "2",
        "€": "EUR",
        "§": "Par.",
        "·": "|",
        "–": "-",
        "—": "-",
        "„": '"',
        "“": '"',
    }
    for k, v in replacements.items():
        s = s.replace(k, v)
    return s.encode("latin-1", "replace").decode("latin-1")


class _ReportPDF(FPDF):
    def __init__(self, use_unicode: bool, title_text: str) -> None:
        super().__init__(orientation="P", unit="mm", format="A4")
        self.use_unicode = use_unicode
        self.title_text = title_text
        if use_unicode:
            self.add_font("DejaVu", "", DEJAVU_PATHS[0])
            self.add_font("DejaVu", "B", DEJAVU_PATHS[1])
            self.font_family_name = "DejaVu"
        else:
            self.font_family_name = "Helvetica"
        self.set_auto_page_break(auto=True, margin=14)

    def txt(self, value: Any) -> str:
        return str(value) if self.use_unicode else _latin1_safe(value)

    def header(self) -> None:
        self.set_fill_color(15, 23, 42)
        self.rect(0, 0, 210, 20, "F")
        self.set_text_color(248, 250, 252)
        self.set_font(self.font_family_name, "B", 12)
        self.set_xy(12, 5)
        self.cell(0, 6, self.txt(self.title_text))
        self.set_font(self.font_family_name, "", 8)
        self.set_text_color(148, 163, 184)
        self.set_xy(12, 11.5)
        self.cell(0, 5, self.txt("400V Verteilnetz-Simulation | Smart Grid VR & Desktop (DSGVO: anonymisiert)"))
        self.set_text_color(15, 23, 42)
        self.ln(14)

    def footer(self) -> None:
        self.set_y(-11)
        self.set_font(self.font_family_name, "", 7.5)
        self.set_text_color(100, 116, 139)
        self.cell(0, 6, self.txt(f"Seite / Page {self.page_no()}"), align="C")


def _draw_chart(
    pdf: _ReportPDF,
    x: float,
    y: float,
    w: float,
    h: float,
    series: List[Dict[str, Any]],
    title: str,
) -> None:
    pdf.set_font(pdf.font_family_name, "B", 9.5)
    pdf.set_xy(x, y)
    pdf.set_text_color(15, 23, 42)
    pdf.cell(w, 5, pdf.txt(title))

    cy = y + 6.5
    ch = h - 10
    pdf.set_fill_color(248, 250, 252)
    pdf.set_draw_color(203, 213, 225)
    pdf.rect(x, cy, w, ch, "DF")

    # Reference lines: 0%, 50%, 100%, 120% load
    for pct in (0, 50, 80, 100, 120):
        py = cy + ch - (pct / 120.0) * ch
        if pct == 100:
            pdf.set_draw_color(239, 68, 68)
        elif pct == 80:
            pdf.set_draw_color(245, 158, 11)
        else:
            pdf.set_draw_color(226, 232, 240)
        pdf.line(x, py, x + w, py)
        pdf.set_font(pdf.font_family_name, "", 6.5)
        pdf.set_text_color(100, 116, 139)
        pdf.set_xy(x + 1, py - 3)
        pdf.cell(10, 3, f"{pct}%")

    def plot_line(key: str, rgb: tuple[int, int, int], width_mm: float = 0.55) -> None:
        pdf.set_draw_color(*rgb)
        pdf.set_line_width(width_mm)
        for i in range(len(series) - 1):
            v1 = max(0.0, min(120.0, float(series[i][key])))
            v2 = max(0.0, min(120.0, float(series[i + 1][key])))
            x1 = x + 10 + (i / 23.0) * (w - 14)
            x2 = x + 10 + ((i + 1) / 23.0) * (w - 14)
            y1 = cy + ch - (v1 / 120.0) * ch
            y2 = cy + ch - (v2 / 120.0) * ch
            pdf.line(x1, y1, x2, y2)

    plot_line("max_line_load_pct", (14, 165, 233), 0.7)
    plot_line("trafo_load_pct", (16, 185, 129), 0.6)
    pdf.set_line_width(0.2)

    # X axis hours
    pdf.set_font(pdf.font_family_name, "", 6.5)
    pdf.set_text_color(71, 85, 105)
    for hr in (0, 6, 12, 18, 23):
        lx = x + 10 + (hr / 23.0) * (w - 14)
        pdf.set_xy(lx - 4, cy + ch + 1)
        pdf.cell(8, 3.5, f"{hr:02d}h", align="C")

    # Legend
    pdf.set_xy(x + w - 76, y)
    pdf.set_text_color(14, 165, 233)
    pdf.cell(38, 5, pdf.txt("— Max. Leitungsauslastung"))
    pdf.set_text_color(16, 185, 129)
    pdf.cell(36, 5, pdf.txt("— Trafo-Auslastung"))
    pdf.set_text_color(15, 23, 42)


def generate_pdf_report(session: Any, lang: str = "de") -> bytes:
    """Create a structured PDF report with KPI tables, 24h chart and economics."""
    de = lang != "en"
    use_unicode = all(os.path.exists(p) for p in DEJAVU_PATHS)
    title = (
        "Simulationsbericht – Energiewende im Verteilnetz"
        if de
        else "Simulation Report – Energy Transition in Distribution Grids"
    )
    pdf = _ReportPDF(use_unicode=use_unicode, title_text=title)
    pdf.add_page()

    st = session.state
    sim = session.simulation
    snap = sim["snapshot"]
    econ = sim["economics"]
    wk = sim["weekly_balance"]
    gam = sim["gamification"]

    # Scenario summary box
    pdf.set_font(pdf.font_family_name, "B", 11)
    pdf.cell(0, 7, pdf.txt("1. Szenario & Zusammenfassung" if de else "1. Scenario & Summary"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.set_font(pdf.font_family_name, "", 9)
    day_labels = {
        "winter_workday": "Winter-Werktag" if de else "Winter Workday",
        "summer_sunday": "Sommer-Sonntag" if de else "Summer Sunday",
        "transition_workday": "Übergangs-Werktag" if de else "Transition Workday",
    }
    density_label = (
        ("Städtisch (dicht)" if st["density"] == "urban" else "Ländlich (locker)")
        if de
        else ("Urban (dense)" if st["density"] == "urban" else "Rural (sparse)")
    )
    rows_meta = [
        ("Session-ID", f"{session.session_id}  (Rev. {session.revision})"),
        ("Bebauungsdichte / Density", density_label),
        ("Klimaregion / Climate", st.get("climate_region", "rheinland")),
        ("Tagestyp & Uhrzeit / Day & Hour", f"{day_labels.get(st['day_type'], st['day_type'])} · {st['hour']:02d}:00"),
        ("Transformator", f"{st['trafo']['rated_kva']} kVA · rONT: {'ON' if st['trafo']['ront_enabled'] else 'OFF'} · Tap: {st['trafo']['tap_percent']:+.1f}%"),
        ("Gamification-Score", f"{gam['score']} / 100  ({'STABIL' if gam['kpis']['grid_stable'] else 'GRENZWERT ÜBERSCHRITTEN'})"),
    ]
    for k, v in rows_meta:
        pdf.set_fill_color(241, 245, 249)
        pdf.cell(62, 6, pdf.txt(k), border=1, fill=True)
        pdf.cell(0, 6, pdf.txt(v), border=1, new_x=XPos.LMARGIN, new_y=YPos.NEXT)

    pdf.ln(4)

    # Nodes K1..K4 table
    pdf.set_font(pdf.font_family_name, "B", 11)
    pdf.cell(0, 7, pdf.txt("2. Netzknoten (aktueller Zeitpunkt)" if de else "2. Grid Nodes (current hour)"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    headers = ["Knoten", "Spannung [V]", "ΔU [%]", "Strom [A]", "Leistung [kW]", "Auslastung [%]", "Status"] if de else [
        "Node", "Voltage [V]", "ΔU [%]", "Current [A]", "Power [kW]", "Load [%]", "Status"
    ]
    widths = [42, 24, 20, 22, 26, 26, 26]
    pdf.set_font(pdf.font_family_name, "B", 8.5)
    pdf.set_fill_color(30, 41, 59)
    pdf.set_text_color(248, 250, 252)
    for h_txt, w in zip(headers, widths):
        pdf.cell(w, 6.5, pdf.txt(h_txt), border=1, fill=True, align="C")
    pdf.ln()

    pdf.set_font(pdf.font_family_name, "", 8.5)
    pdf.set_text_color(15, 23, 42)
    for nid in ("K1", "K2", "K3", "K4"):
        n = snap["nodes"][nid]
        label = n["label_de"] if de else n["label_en"]
        if n["status"] == "critical":
            pdf.set_fill_color(254, 226, 226)
        elif n["status"] == "warning":
            pdf.set_fill_color(254, 243, 199)
        else:
            pdf.set_fill_color(220, 252, 231)
        vals = [
            label,
            f"{n['voltage_v']:.1f}",
            f"{n['delta_u_pct']:+.2f}",
            f"{n['current_a']:.1f}",
            f"{n['power_kw']:.1f}",
            f"{n['load_pct']:.1f}",
            n["status"].upper(),
        ]
        for idx, (val, w) in enumerate(zip(vals, widths)):
            pdf.cell(w, 6, pdf.txt(val), border=1, fill=(idx == 6), align=("L" if idx == 0 else "C"))
        pdf.ln()

    pdf.ln(4)

    # 24h chart
    chart_title = "3. 24h-Auslastungsverlauf (%)" if de else "3. 24h Load Profile (%)"
    _draw_chart(pdf, 12, pdf.get_y(), 186, 52, sim["timeseries_24h"], chart_title)
    pdf.set_y(pdf.get_y() + 56)

    # Weekly balance & economics side-by-side summary
    pdf.set_font(pdf.font_family_name, "B", 11)
    pdf.cell(0, 7, pdf.txt("4. Wochenbilanz & Wirtschaftlichkeit" if de else "4. Weekly Balance & Economics"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    pdf.set_font(pdf.font_family_name, "", 8.5)
    econ_rows = [
        ("Verbrauch / Woche", f"{wk['consumption_kwh']:,.0f} kWh", "CAPEX Netzmaßnahmen", f"{econ['capex_grid_eur']:,.0f} EUR"),
        ("PV-Erzeugung / Woche", f"{wk['pv_generation_kwh']:,.0f} kWh", "Klass. Kupfer-Referenz", f"{econ['copper_baseline_eur']:,.0f} EUR"),
        ("Autarkiegrad", f"{wk['autarky_pct']:.1f} %", "Ersparnis vs. Kupfer", f"{econ['savings_vs_copper_eur']:,.0f} EUR"),
        ("CO₂-Einsparung / Woche", f"{wk['co2_saved_kg']:,.0f} kg", "Aufgrabungsstrecke", f"{econ['excavation_meters']:.0f} / {econ['total_street_meters']:.0f} m"),
    ]
    for a, b, c, d in econ_rows:
        pdf.set_fill_color(241, 245, 249)
        pdf.cell(46, 6, pdf.txt(a), border=1, fill=True)
        pdf.cell(46, 6, pdf.txt(b), border=1)
        pdf.cell(48, 6, pdf.txt(c), border=1, fill=True)
        pdf.cell(46, 6, pdf.txt(d), border=1, new_x=XPos.LMARGIN, new_y=YPos.NEXT)

    pdf.ln(4)

    # Buildings table
    pdf.set_font(pdf.font_family_name, "B", 11)
    pdf.cell(0, 7, pdf.txt("5. Gebäude & Energieanlagen" if de else "5. Buildings & Assets"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
    b_headers = ["Gebäude", "Typ", "Saniert", "WP [kW]", "§14a", "PV [kWp]", "Speicher", "FZ", "WB [kW]"]
    b_widths = [44, 20, 15, 16, 14, 18, 20, 21, 18]
    pdf.set_font(pdf.font_family_name, "B", 8)
    pdf.set_fill_color(30, 41, 59)
    pdf.set_text_color(248, 250, 252)
    for h_txt, w in zip(b_headers, b_widths):
        pdf.cell(w, 6, pdf.txt(h_txt), border=1, fill=True, align="C")
    pdf.ln()
    pdf.set_font(pdf.font_family_name, "", 8)
    pdf.set_text_color(15, 23, 42)
    for house in st["houses"]:
        vals = [
            house["name"] if de else house["name_en"],
            house["building_type"],
            "Ja" if house["renovated"] else "Nein",
            str(house["heat_pump_kw"]),
            "Ja" if house["hp_flex_14a"] else "-",
            str(house["pv_kwp"]),
            f"{house['battery_kwh']} kWh",
            "E-Auto" if house["vehicle_type"] == "ev" else "Verbrenner",
            str(house["wallbox_kw"]),
        ]
        for idx, (val, w) in enumerate(zip(vals, b_widths)):
            pdf.cell(w, 5.5, pdf.txt(val), border=1, align=("L" if idx == 0 else "C"))
        pdf.ln()

    if snap["alerts"]:
        pdf.ln(3)
        pdf.set_font(pdf.font_family_name, "B", 9.5)
        pdf.set_text_color(185, 28, 28)
        pdf.cell(0, 6, pdf.txt("Aktive Warnungen / Active Alerts:"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        pdf.set_font(pdf.font_family_name, "", 8.5)
        for al in snap["alerts"]:
            msg = al["message_de"] if de else al["message_en"]
            pdf.cell(0, 5, pdf.txt(f"- [{al['level'].upper()}] {msg}"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        pdf.set_text_color(15, 23, 42)

    raw = pdf.output()
    return bytes(raw) if isinstance(raw, (bytes, bytearray)) else raw.encode("latin-1")


def _style_header(ws: openpyxl.worksheet.worksheet.Worksheet, row_idx: int, col_count: int) -> None:
    fill = PatternFill(start_color="0F172A", end_color="0F172A", fill_type="solid")
    font = Font(color="F8FAFC", bold=True)
    for c in range(1, col_count + 1):
        cell = ws.cell(row=row_idx, column=c)
        cell.fill = fill
        cell.font = font
        cell.alignment = Alignment(horizontal="center", vertical="center")


def _autosize(ws: openpyxl.worksheet.worksheet.Worksheet) -> None:
    for col in ws.columns:
        max_len = 10
        col_letter = col[0].column_letter
        for cell in col:
            val = "" if cell.value is None else str(cell.value)
            max_len = max(max_len, min(42, len(val) + 3))
        ws.column_dimensions[col_letter].width = max_len


def generate_xlsx_report(session: Any, lang: str = "de") -> bytes:
    """Create a 5-sheet Excel (.xlsx) workbook of the current simulation session."""
    de = lang != "en"
    wb = openpyxl.Workbook()
    st = session.state
    sim = session.simulation
    snap = sim["snapshot"]
    wk = sim["weekly_balance"]
    econ = sim["economics"]
    gam = sim["gamification"]

    # Sheet 1: Summary
    ws1 = wb.active
    ws1.title = "Zusammenfassung" if de else "Summary"
    ws1.append(["Parameter", "Wert" if de else "Value", "Einheit / Hinweis" if de else "Unit / Note"])
    _style_header(ws1, 1, 3)
    summary_rows = [
        ("Session-ID", session.session_id, f"Revision {session.revision}"),
        ("Bebauungsdichte", st["density"], "urban / rural"),
        ("Klimaregion", st.get("climate_region", "rheinland"), "rheinland / mittelgebirge / sued"),
        ("Tagestyp", st["day_type"], ""),
        ("Uhrzeit", f"{st['hour']:02d}:00", "h"),
        ("Trafo Nennleistung", st["trafo"]["rated_kva"], "kVA"),
        ("rONT aktiv", "Ja" if st["trafo"]["ront_enabled"] else "Nein", ""),
        ("Trafo-Stufe (effektiv)", snap["trafo"]["effective_tap_pct"], "%"),
        ("Gamification Score", gam["score"], "0 - 100"),
        ("Netz stabil (<95% / <6%)", "Ja" if gam["kpis"]["grid_stable"] else "Nein", "DIN EN 50160 / VDE"),
        ("Wochenverbrauch", wk["consumption_kwh"], "kWh"),
        ("PV-Erzeugung / Woche", wk["pv_generation_kwh"], "kWh"),
        ("Rückspeisung / Woche", wk["grid_export_kwh"], "kWh"),
        ("Autarkiegrad", wk["autarky_pct"], "%"),
        ("CO2-Einsparung / Woche", wk["co2_saved_kg"], "kg"),
        ("CAPEX Netzmaßnahmen", econ["capex_grid_eur"], "EUR"),
        ("Klass. Kupfer-Referenz", econ["copper_baseline_eur"], "EUR"),
        ("Ersparnis vs. Kupfer", econ["savings_vs_copper_eur"], "EUR"),
        ("Aufgrabungsstrecke", econ["excavation_meters"], f"m (von {econ['total_street_meters']} m)"),
        ("OPEX / Jahr", econ["opex_eur_yr"], "EUR/a"),
    ]
    for row in summary_rows:
        ws1.append(list(row))
    _autosize(ws1)

    # Sheet 2: Nodes
    ws2 = wb.create_sheet("Netzknoten" if de else "Grid_Nodes")
    ws2.append(["Node ID", "Bezeichnung", "U [V]", "U Phase [V]", "ΔU [%]", "I [A]", "P [kW]", "Auslastung [%]", "Status"])
    _style_header(ws2, 1, 9)
    for nid in ("K1", "K2", "K3", "K4"):
        n = snap["nodes"][nid]
        ws2.append([
            nid,
            n["label_de"] if de else n["label_en"],
            n["voltage_v"],
            n["voltage_phase_v"],
            n["delta_u_pct"],
            n["current_a"],
            n["power_kw"],
            n["load_pct"],
            n["status"],
        ])
    _autosize(ws2)

    # Sheet 3: Lines
    ws3 = wb.create_sheet("Leitungen" if de else "Lines")
    ws3.append(["Line ID", "Abschnitt", "Kabeltyp", "Länge [m]", "P [kW]", "Q [kvar]", "I [A]", "I_max [A]", "Auslastung [%]", "Richtung", "Status"])
    _style_header(ws3, 1, 11)
    for lid in ("line_1", "line_2", "line_3"):
        ln = snap["lines"][lid]
        ws3.append([
            lid,
            ln["label"],
            ln["cable_label"],
            ln["length_m"],
            ln["p_kw"],
            ln["q_kvar"],
            ln["current_a"],
            ln["i_max_a"],
            ln["load_pct"],
            ln["flow_direction"],
            ln["status"],
        ])
    _autosize(ws3)

    # Sheet 4: Buildings & Assets
    ws4 = wb.create_sheet("Gebaeude_Anlagen" if de else "Buildings_Assets")
    ws4.append([
        "House ID", "Name", "Typ", "Segment", "Saniert", "WP [kW]", "§14a Flex",
        "PV [kWp]", "Speicher [kWh]", "Fahrzeug", "Wallbox [kW]", "Smart-Laden",
    ])
    _style_header(ws4, 1, 12)
    for h in st["houses"]:
        ws4.append([
            h["id"],
            h["name"] if de else h["name_en"],
            h["building_type"],
            h["segment"],
            "Ja" if h["renovated"] else "Nein",
            h["heat_pump_kw"],
            "Ja" if h["hp_flex_14a"] else "Nein",
            h["pv_kwp"],
            h["battery_kwh"],
            "E-Auto" if h["vehicle_type"] == "ev" else "Verbrenner",
            h["wallbox_kw"],
            "Ja" if h["smart_charging"] else "Nein",
        ])
    _autosize(ws4)

    # Sheet 5: 24h Timeseries
    ws5 = wb.create_sheet("Zeitreihe_24h" if de else "Timeseries_24h")
    ws5.append([
        "Stunde [h]", "U_K1 [V]", "U_K2 [V]", "U_K3 [V]", "U_K4 [V]",
        "ΔU_K3 [%]", "ΔU_K4 [%]", "Trafo [%]", "L1 [%]", "L2 [%]", "L3 [%]",
        "Last gesamt [kW]", "PV gesamt [kW]",
    ])
    _style_header(ws5, 1, 13)
    for pt in sim["timeseries_24h"]:
        ws5.append([
            pt["hour"], pt["u_k1"], pt["u_k2"], pt["u_k3"], pt["u_k4"],
            pt["du_k3_pct"], pt["du_k4_pct"], pt["trafo_load_pct"],
            pt["line1_load_pct"], pt["line2_load_pct"], pt["line3_load_pct"],
            pt["total_load_kw"], pt["total_pv_kw"],
        ])
    _autosize(ws5)

    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()
