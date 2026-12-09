import os
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side

output_dir = "sheets"
os.makedirs(output_dir, exist_ok=True)
output_path = os.path.join(output_dir, "PixelToPieces_Sprint5.xlsx")

wb = openpyxl.Workbook()
ws = wb.active
ws.title = "Sprint 5"

# Ensure grid lines are visible
ws.views.sheetView[0].showGridLines = True

# --- Style Definitions ---
FONT_FAMILY = "Calibri"

title_font = Font(name=FONT_FAMILY, size=16, bold=True, color="173424")
subtitle_font = Font(name=FONT_FAMILY, size=10, italic=True, color="595959")
header_font = Font(name=FONT_FAMILY, size=11, bold=True, color="FFFFFF")
data_font = Font(name=FONT_FAMILY, size=10, color="000000")
data_bold_font = Font(name=FONT_FAMILY, size=10, bold=True, color="000000")

# Palette fills
header_fill = PatternFill(start_color="173424", end_color="173424", fill_type="solid")  # Heidelberg Forest Green
zebra_fill = PatternFill(start_color="F9FAFB", end_color="F9FAFB", fill_type="solid")   # Clean gray striping
not_started_fill = PatternFill(start_color="FFF2CC", end_color="FFF2CC", fill_type="solid") # Soft yellow
no_verified_fill = PatternFill(start_color="FCE4D6", end_color="FCE4D6", fill_type="solid") # Soft coral

# Borders
thin_line = Side(style="thin", color="D9D9D9")
border_box = Border(left=thin_line, right=thin_line, top=thin_line, bottom=thin_line)
header_border = Border(
    left=thin_line,
    right=thin_line,
    top=Side(style="medium", color="173424"),
    bottom=Side(style="medium", color="173424")
)

# Alignments
align_center = Alignment(horizontal="center", vertical="center")
align_left = Alignment(horizontal="left", vertical="center")
align_left_wrap = Alignment(horizontal="left", vertical="center", wrap_text=True)

# Title Rows
ws["A1"] = "PixelToPieces — Sprint 5 Backlog & Verification Tracker"
ws["A1"].font = title_font
ws["A1"].alignment = align_left

ws["A2"] = "Scope: Catalog Expansion (Letterheads/Flyers), Gateway Integration, Dynamic Pre-Flight & Gang-Run Imposition"
ws["A2"].font = subtitle_font
ws["A2"].alignment = align_left

ws.row_dimensions[1].height = 28
ws.row_dimensions[2].height = 18
ws.row_dimensions[3].height = 26

headers = [
    "Sprint",
    "Module",
    "Task",
    "Type",
    "Owner",
    "Status",
    "Verified?",
    "Acceptance Criteria (how to verify)",
    "Notes"
]

for col_idx, header in enumerate(headers, 1):
    cell = ws.cell(row=3, column=col_idx, value=header)
    cell.font = header_font
    cell.fill = header_fill
    cell.alignment = align_center
    cell.border = header_border

# --- Sprint 5 Task Dataset ---
tasks = [
    (
        "Sprint 5",
        "Catalog Expansion",
        "Step 1 — Multi-Product Catalog & Dimension Matrix (Letterheads A4, Marketing Flyers A5/A4, Envelopes DL)",
        "Build",
        "Dev A",
        "Not Started",
        "No",
        "Seed and configure products with custom dimensions, GSM substrate pricing matrices, and dynamic pre-flight validation profiles per product type.",
        "Must extend PreflightService to dynamically inspect dimensions based on product SKU (not hardcoded to visiting cards)."
    ),
    (
        "Sprint 5",
        "Payment Gateway",
        "Step 2 — Production Payment Gateway & Webhook Signature Engine (Razorpay / Stripe integration with HMAC verification)",
        "Build",
        "Dev B",
        "Not Started",
        "No",
        "Order checkout initiates server-side payment order; webhook validates HMAC SHA256 signature and advances state to PRODUCTION_QUEUED automatically.",
        "Must handle payment failures, signature tampering, and prevent duplicate status triggers via idempotency keys."
    ),
    (
        "Sprint 5",
        "Imposition Engine",
        "Step 3 — Gang-Run Imposition Layout Generator (Batching multiple customer orders onto master Heidelberg parent sheets)",
        "Build",
        "Dev A",
        "Not Started",
        "No",
        "API endpoint /api/v1/admin/production/impose calculates optimal bounding grid layout for queued items sharing GSM/finish, rendering preview SVG/layout metadata.",
        "Outputs sheet layout with crop marks, color registration bars, and job ID reference labels."
    ),
    (
        "Sprint 5",
        "Proofing & Export",
        "Step 4 — Customer Visual Proofing Canvas & Hi-Res Print PDF Generator",
        "Build",
        "Dev B",
        "Not Started",
        "No",
        "Interactive proof modal displaying trim/safe/bleed overlay; automated backend worker generates press-ready CMYK PDF/X-1a with embedded bleed.",
        "Generated PDF downloadable directly from Admin Operator queue."
    ),
    (
        "Sprint 5",
        "System End-to-End",
        "Step 5 — Master Integration Verification & Multi-Product Flow Pass",
        "Verification",
        "Both",
        "Not Started",
        "No",
        "End-to-end run: Multi-product order creation -> Webhook payment -> Dynamic pre-flight -> Gang-run imposition -> Final dispatch verification.",
        "Zero mock data, live database mutations, and automated integration assertions."
    ),
]

# --- Populate Rows ---
start_row = 4
for i, row_data in enumerate(tasks):
    current_row = start_row + i
    ws.row_dimensions[current_row].height = 42
    is_even = (i % 2 == 1)

    for col_idx, value in enumerate(row_data, 1):
        cell = ws.cell(row=current_row, column=col_idx, value=value)
        cell.font = data_font
        cell.border = border_box
        cell.fill = zebra_fill if is_even else PatternFill(fill_type=None)

        if col_idx in (1, 4, 5):
            cell.alignment = align_center
        elif col_idx == 6:
            cell.alignment = align_center
            cell.font = data_bold_font
            cell.fill = not_started_fill
        elif col_idx == 7:
            cell.alignment = align_center
            cell.font = data_bold_font
            cell.fill = no_verified_fill
        elif col_idx in (8, 9):
            cell.alignment = align_left_wrap
        else:
            cell.alignment = align_left

# --- Column Widths ---
column_widths = {
    "A": 12,  # Sprint
    "B": 22,  # Module
    "C": 48,  # Task
    "D": 15,  # Type
    "E": 12,  # Owner
    "F": 15,  # Status
    "G": 13,  # Verified?
    "H": 46,  # Acceptance Criteria
    "I": 38   # Notes
}

for col_letter, width in column_widths.items():
    ws.column_dimensions[col_letter].width = width

wb.save(output_path)
print(f"Generated {output_path} successfully.")