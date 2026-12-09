export type SheetProfileType = 'SM74_HALF' | 'CD102_FULL';

export interface SheetProfile {
  id: SheetProfileType;
  name: string;
  pressModel: string;
  sheetWidthMm: number;
  sheetHeightMm: number;
  margins: {
    gripperLeadMm: number;
    tailMm: number;
    leftMm: number;
    rightMm: number;
  };
  printableWidthMm: number;
  printableHeightMm: number;
}

export const SHEET_PROFILES: Record<SheetProfileType, SheetProfile> = {
  SM74_HALF: {
    id: 'SM74_HALF',
    name: 'Heidelberg Speedmaster SM 74 (Half Sheet)',
    pressModel: 'Heidelberg Speedmaster SM 74',
    sheetWidthMm: 736.6,
    sheetHeightMm: 508.0,
    margins: {
      gripperLeadMm: 15.0,
      tailMm: 8.0,
      leftMm: 8.0,
      rightMm: 8.0,
    },
    printableWidthMm: 720.6, // 736.6 - 8 - 8
    printableHeightMm: 485.0, // 508.0 - 15 - 8
  },
  CD102_FULL: {
    id: 'CD102_FULL',
    name: 'Heidelberg Speedmaster CD 102 (Full Sheet)',
    pressModel: 'Heidelberg Speedmaster CD 102',
    sheetWidthMm: 1020.0,
    sheetHeightMm: 720.0,
    margins: {
      gripperLeadMm: 15.0,
      tailMm: 8.0,
      leftMm: 8.0,
      rightMm: 8.0,
    },
    printableWidthMm: 1004.0, // 1020 - 8 - 8
    printableHeightMm: 697.0, // 720 - 15 - 8
  },
};

export interface ImpositionCandidateItem {
  orderId: string;
  orderNumber: string;
  itemId: string;
  productName: string;
  sku?: string | null;
  customerName: string;
  customerEmail: string;
  artworkFileId: string;
  shape?: string | null;
  substrate?: string | null;
  trimWidthMm: number;
  trimHeightMm: number;
  bleedMm: number;
  quantity: number;
}

export interface ImpositionCell {
  cellIndex: number;
  col: number;
  row: number;
  xMm: number;
  yMm: number;
  widthMm: number; // cut width including bleed
  heightMm: number; // cut height including bleed
  trimWidthMm: number;
  trimHeightMm: number;
  bleedMm: number;
  isOccupied: boolean;
  orderId?: string | null;
  orderNumber?: string | null;
  itemId?: string | null;
  productName?: string | null;
  customerName?: string | null;
  artworkFileId?: string | null;
  shape?: string | null;
}

export interface ImpositionResult {
  sheetProfile: SheetProfileType;
  sheetDimensions: { widthMm: number; heightMm: number };
  printableDimensions: { widthMm: number; heightMm: number };
  margins: { gripperMm: number; tailMm: number; sideMm: number };
  totalUpCount: number;
  utilizedSlots: number;
  sheetEfficiencyPercent: number;
  substrate: string;
  grid: {
    columns: number;
    rows: number;
    itemCutWidthMm: number;
    itemCutHeightMm: number;
    gutterMm: number;
    isRotated: boolean;
  };
  ordersIncluded: string[];
  orderNumbers: string[];
  cells: ImpositionCell[];
  svgLayout: string;
  generatedAt: string;
}

export class ImpositionService {
  public defaultGutterMm = 3.0;

  /**
   * Calculates optimal gang-run bounding grid layout and renders vector SVG spec
   */
  public calculateImposition(
    items: ImpositionCandidateItem[],
    options: {
      sheetProfile?: SheetProfileType;
      targetSubstrate?: string;
      gutterMm?: number;
    } = {}
  ): ImpositionResult {
    const profileKey = options.sheetProfile && SHEET_PROFILES[options.sheetProfile] ? options.sheetProfile : 'SM74_HALF';
    const profile = SHEET_PROFILES[profileKey];
    const gutterMm = typeof options.gutterMm === 'number' && options.gutterMm >= 0 ? options.gutterMm : this.defaultGutterMm;

    // Detect or set common substrate
    const substrate = options.targetSubstrate || (items.length > 0 && items[0].substrate) || '350 GSM Artboard';

    // Filter items matching substrate if targetSubstrate is specified (and not 'all')
    const candidateItems = options.targetSubstrate && options.targetSubstrate.toLowerCase() !== 'all'
      ? items.filter((it) => it.substrate?.toLowerCase().includes(options.targetSubstrate!.toLowerCase()) || it.substrate === options.targetSubstrate)
      : items;

    // Baseline dimensions from first candidate or standard visiting card
    const baseTrimW = candidateItems.length > 0 ? candidateItems[0].trimWidthMm : 85.0;
    const baseTrimH = candidateItems.length > 0 ? candidateItems[0].trimHeightMm : 55.0;
    const baseBleed = candidateItems.length > 0 ? candidateItems[0].bleedMm : 3.0;

    const cutW = baseTrimW + 2 * baseBleed;
    const cutH = baseTrimH + 2 * baseBleed;

    // Compare normal vs rotated orientation to maximize grid capacity
    // Normal: item is cutW x cutH
    const colsNormal = Math.floor((profile.printableWidthMm + gutterMm) / (cutW + gutterMm));
    const rowsNormal = Math.floor((profile.printableHeightMm + gutterMm) / (cutH + gutterMm));
    const capNormal = Math.max(0, colsNormal * rowsNormal);

    // Rotated 90 deg: item is cutH x cutW
    const colsRotated = Math.floor((profile.printableWidthMm + gutterMm) / (cutH + gutterMm));
    const rowsRotated = Math.floor((profile.printableHeightMm + gutterMm) / (cutW + gutterMm));
    const capRotated = Math.max(0, colsRotated * rowsRotated);

    let isRotated = false;
    let columns = colsNormal;
    let rows = rowsNormal;
    let cellCutW = cutW;
    let cellCutH = cutH;
    let cellTrimW = baseTrimW;
    let cellTrimH = baseTrimH;

    if (capRotated > capNormal) {
      isRotated = true;
      columns = colsRotated;
      rows = rowsRotated;
      cellCutW = cutH;
      cellCutH = cutW;
      cellTrimW = baseTrimH;
      cellTrimH = baseTrimW;
    }

    const totalUpCount = columns * rows;

    // Center the grid inside the printable area
    const totalGridWidth = columns * cellCutW + (columns - 1) * gutterMm;
    const totalGridHeight = rows * cellCutH + (rows - 1) * gutterMm;

    const startX = profile.margins.leftMm + Math.max(0, (profile.printableWidthMm - totalGridWidth) / 2);
    // Margins: tail at top, gripper at bottom
    const startY = profile.margins.tailMm + Math.max(0, (profile.printableHeightMm - totalGridHeight) / 2);

    const cells: ImpositionCell[] = [];
    const ordersIncludedSet = new Set<string>();
    const orderNumbersSet = new Set<string>();

    let itemIdx = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < columns; c++) {
        const cellIndex = r * columns + c;
        const x = Math.round((startX + c * (cellCutW + gutterMm)) * 100) / 100;
        const y = Math.round((startY + r * (cellCutH + gutterMm)) * 100) / 100;

        const candidate = itemIdx < candidateItems.length ? candidateItems[itemIdx] : null;
        if (candidate) {
          ordersIncludedSet.add(candidate.orderId);
          orderNumbersSet.add(candidate.orderNumber);
          itemIdx++;
        }

        cells.push({
          cellIndex,
          col: c,
          row: r,
          xMm: x,
          yMm: y,
          widthMm: cellCutW,
          heightMm: cellCutH,
          trimWidthMm: cellTrimW,
          trimHeightMm: cellTrimH,
          bleedMm: baseBleed,
          isOccupied: !!candidate,
          orderId: candidate?.orderId || null,
          orderNumber: candidate?.orderNumber || null,
          itemId: candidate?.itemId || null,
          productName: candidate?.productName || null,
          customerName: candidate?.customerName || null,
          artworkFileId: candidate?.artworkFileId || null,
          shape: candidate?.shape || null,
        });
      }
    }

    const utilizedSlots = candidateItems.length;
    // Efficiency: (Total active print area of grid / Sheet area) * 100%
    const totalGridArea = totalUpCount * (cellCutW * cellCutH);
    const totalSheetArea = profile.sheetWidthMm * profile.sheetHeightMm;
    const sheetEfficiencyPercent = Math.round((totalGridArea / totalSheetArea) * 1000) / 10;

    const ordersIncluded = Array.from(ordersIncludedSet);
    const orderNumbers = Array.from(orderNumbersSet);
    const generatedAt = new Date().toISOString();

    const svgLayout = this.renderSvg({
      profile,
      cells,
      columns,
      rows,
      gutterMm,
      substrate,
      totalUpCount,
      utilizedSlots,
      sheetEfficiencyPercent,
      ordersIncluded,
      orderNumbers,
      generatedAt,
      isRotated,
    });

    return {
      sheetProfile: profileKey,
      sheetDimensions: { widthMm: profile.sheetWidthMm, heightMm: profile.sheetHeightMm },
      printableDimensions: { widthMm: profile.printableWidthMm, heightMm: profile.printableHeightMm },
      margins: {
        gripperMm: profile.margins.gripperLeadMm,
        tailMm: profile.margins.tailMm,
        sideMm: profile.margins.leftMm,
      },
      totalUpCount,
      utilizedSlots,
      sheetEfficiencyPercent,
      substrate,
      grid: {
        columns,
        rows,
        itemCutWidthMm: cellCutW,
        itemCutHeightMm: cellCutH,
        gutterMm,
        isRotated,
      },
      ordersIncluded,
      orderNumbers,
      cells,
      svgLayout,
      generatedAt,
    };
  }

  /**
   * Generates a vector SVG visualization of the master sheet imposition
   */
  private renderSvg(ctx: {
    profile: SheetProfile;
    cells: ImpositionCell[];
    columns: number;
    rows: number;
    gutterMm: number;
    substrate: string;
    totalUpCount: number;
    utilizedSlots: number;
    sheetEfficiencyPercent: number;
    ordersIncluded: string[];
    orderNumbers: string[];
    generatedAt: string;
    isRotated: boolean;
  }): string {
    const { profile, cells, substrate, totalUpCount, utilizedSlots, sheetEfficiencyPercent, orderNumbers, generatedAt } = ctx;
    const W = profile.sheetWidthMm;
    const H = profile.sheetHeightMm;

    // Margins
    const gripperH = profile.margins.gripperLeadMm; // 15mm
    const tailH = profile.margins.tailMm; // 8mm
    const leftW = profile.margins.leftMm; // 8mm
    const rightW = profile.margins.rightMm; // 8mm

    const printableX = leftW;
    const printableY = tailH;
    const printableW = profile.printableWidthMm;
    const printableH = profile.printableHeightMm;

    // SVG elements accumulation
    const cellSvgs: string[] = [];
    const cropMarkSvgs: string[] = [];

    for (const cell of cells) {
      const { xMm, yMm, widthMm, heightMm, bleedMm, isOccupied, orderNumber, customerName, shape } = cell;
      const trimX = xMm + bleedMm;
      const trimY = yMm + bleedMm;
      const trimW = widthMm - 2 * bleedMm;
      const trimH = heightMm - 2 * bleedMm;

      // Card fill & stroke
      const fill = isOccupied ? '#1e293b' : '#f8fafc';
      const stroke = isOccupied ? '#334155' : '#e2e8f0';
      const cornerRadius = shape === 'rounded' ? 3 : 0;

      // Cell rectangle
      cellSvgs.push(`
        <g id="cell-${cell.cellIndex}" class="imposition-cell" data-occupied="${isOccupied}">
          <!-- Full Bleed Cut Box -->
          <rect x="${xMm}" y="${yMm}" width="${widthMm}" height="${heightMm}" fill="${fill}" stroke="${stroke}" stroke-width="0.3" rx="${cornerRadius}" />
          <!-- Finished Trim Line -->
          <rect x="${trimX}" y="${trimY}" width="${trimW}" height="${trimH}" fill="none" stroke="${isOccupied ? '#10b981' : '#cbd5e1'}" stroke-dasharray="1.5,1" stroke-width="0.25" rx="${cornerRadius}" />
          ${isOccupied ? `
            <text x="${trimX + 3}" y="${trimY + 8}" fill="#38bdf8" font-size="3.2" font-family="monospace" font-weight="bold">${orderNumber || ''}</text>
            <text x="${trimX + 3}" y="${trimY + 14}" fill="#94a3b8" font-size="2.6" font-family="sans-serif">${(customerName || '').slice(0, 18)}</text>
            <text x="${trimX + trimW - 3}" y="${trimY + 8}" text-anchor="end" fill="#10b981" font-size="2.4" font-family="sans-serif" font-weight="bold">300 DPI</text>
            <circle cx="${trimX + trimW - 6}" cy="${trimY + trimH - 6}" r="1.5" fill="#10b981" />
          ` : `
            <text x="${xMm + widthMm / 2}" y="${yMm + heightMm / 2 + 1}" text-anchor="middle" fill="#cbd5e1" font-size="3.5" font-family="sans-serif">SLOT ${cell.cellIndex + 1}</text>
          `}
        </g>
      `);

      // L-Shaped 5mm Corner Crop Marks for Polar guillotine cutters
      const tick = 5.0;
      // Top-Left
      cropMarkSvgs.push(`
        <path d="M ${trimX - tick} ${trimY} L ${trimX} ${trimY} M ${trimX} ${trimY - tick} L ${trimX} ${trimY}" stroke="#0f172a" stroke-width="0.2" fill="none" />
      `);
      // Top-Right
      cropMarkSvgs.push(`
        <path d="M ${trimX + trimW} ${trimY} L ${trimX + trimW + tick} ${trimY} M ${trimX + trimW} ${trimY - tick} L ${trimX + trimW} ${trimY}" stroke="#0f172a" stroke-width="0.2" fill="none" />
      `);
      // Bottom-Left
      cropMarkSvgs.push(`
        <path d="M ${trimX - tick} ${trimY + trimH} L ${trimX} ${trimY + trimH} M ${trimX} ${trimY + trimH} L ${trimX} ${trimY + trimH + tick}" stroke="#0f172a" stroke-width="0.2" fill="none" />
      `);
      // Bottom-Right
      cropMarkSvgs.push(`
        <path d="M ${trimX + trimW} ${trimY + trimH} L ${trimX + trimW + tick} ${trimY + trimH} M ${trimX + trimW} ${trimY + trimH} L ${trimX + trimW} ${trimY + trimH + tick}" stroke="#0f172a" stroke-width="0.2" fill="none" />
      `);
    }

    // CMYK Densitometer Calibration Strips along the bottom gripper edge
    const cmykStrips: string[] = [];
    const patches = [
      { color: '#00FFFF', label: 'C 100%' },
      { color: '#80FFFF', label: 'C 50%' },
      { color: '#FF00FF', label: 'M 100%' },
      { color: '#FF80FF', label: 'M 50%' },
      { color: '#FFFF00', label: 'Y 100%' },
      { color: '#FFFF80', label: 'Y 50%' },
      { color: '#000000', label: 'K 100%' },
      { color: '#808080', label: 'K 50%' },
      { color: '#404040', label: '3C GRAY' },
    ];
    const patchW = 10.0;
    const patchH = 5.0;
    const stripStartX = W / 2 - (patches.length * patchW) / 2;
    const stripY = H - gripperH + 5.0;

    patches.forEach((p, idx) => {
      const px = stripStartX + idx * patchW;
      cmykStrips.push(`
        <rect x="${px}" y="${stripY}" width="${patchW}" height="${patchH}" fill="${p.color}" stroke="#000" stroke-width="0.15" />
        <text x="${px + patchW / 2}" y="${stripY + patchH + 2.5}" text-anchor="middle" font-size="1.5" font-family="monospace" fill="#64748b">${p.label}</text>
      `);
    });

    // Concentric Circle Registration Crosshairs at Sheet Midpoints
    const registrationMarks: string[] = [];
    const markPositions = [
      { x: W / 2, y: 4 }, // Top midpoint
      { x: W / 2, y: H - 4 }, // Bottom midpoint
      { x: 4, y: H / 2 }, // Left midpoint
      { x: W - 4, y: H / 2 }, // Right midpoint
    ];
    markPositions.forEach((pos) => {
      registrationMarks.push(`
        <g transform="translate(${pos.x}, ${pos.y})">
          <circle cx="0" cy="0" r="3" fill="none" stroke="#000000" stroke-width="0.2" />
          <circle cx="0" cy="0" r="5" fill="none" stroke="#000000" stroke-width="0.2" />
          <line x1="-7" y1="0" x2="7" y2="0" stroke="#000000" stroke-width="0.2" />
          <line x1="0" y1="-7" x2="0" y2="7" stroke="#000000" stroke-width="0.2" />
        </g>
      `);
    });

    // Jobs reference label
    const jobListSnippet = orderNumbers.slice(0, 10).join(', ') + (orderNumbers.length > 10 ? '...' : '');

    return `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" height="100%" style="background-color: #ffffff; user-select: none;">
  <defs>
    <!-- Pattern for Gripper Zone -->
    <pattern id="gripperStripe" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <line x1="0" y1="0" x2="0" y2="8" stroke="#cbd5e1" stroke-width="2" />
    </pattern>
  </defs>

  <!-- MASTER SHEET BOUNDING BOX -->
  <rect x="0" y="0" width="${W}" height="${H}" fill="#ffffff" stroke="#0f172a" stroke-width="0.8" />

  <!-- GRIPPER LEAD MARGIN (BOTTOM 15MM) -->
  <rect x="0" y="${H - gripperH}" width="${W}" height="${gripperH}" fill="url(#gripperStripe)" stroke="#94a3b8" stroke-width="0.3" />
  <text x="12" y="${H - gripperH + 9}" font-family="sans-serif" font-size="3.5" font-weight="bold" fill="#475569" letter-spacing="0.5">
    GRIPPER LEAD EDGE — 15MM (NO PRINT ZONE / PRESS CYLINDER CLAMPS)
  </text>

  <!-- PRINTABLE BOUNDARY -->
  <rect x="${printableX}" y="${printableY}" width="${printableW}" height="${printableH}" fill="none" stroke="#e2e8f0" stroke-width="0.4" stroke-dasharray="3,2" />

  <!-- PRESS SLUG & SHEET METADATA HEADER (TAIL MARGIN) -->
  <g id="press-slug" transform="translate(10, 5.5)">
    <text font-family="sans-serif" font-size="2.6" font-weight="bold" fill="#0f172a">
      PIXELTOPIECES GANG-RUN IMPOSITION | ${profile.pressModel.toUpperCase()} | SHEET: ${W} x ${H} mm
    </text>
    <text y="3.5" font-family="sans-serif" font-size="2.2" fill="#64748b">
      SUBSTRATE: ${substrate} | TOTAL UP: ${totalUpCount} | UTILIZED: ${utilizedSlots} (${sheetEfficiencyPercent}% EFFICIENCY) | JOBS: ${jobListSnippet || 'NONE'}
    </text>
    <text y="7.0" font-family="monospace" font-size="1.8" fill="#94a3b8">
      CTP GENERATED: ${generatedAt} | POLAR CUTTER GUTTER: ${ctx.gutterMm}mm
    </text>
  </g>

  <!-- GRID CELLS -->
  <g id="imposition-cells">
    ${cellSvgs.join('\n')}
  </g>

  <!-- POLAR GUILLOTINE CROP TICKS -->
  <g id="crop-marks">
    ${cropMarkSvgs.join('\n')}
  </g>

  <!-- CMYK DENSITOMETER CALIBRATION BARS -->
  <g id="cmyk-calibration-bar">
    ${cmykStrips.join('\n')}
  </g>

  <!-- CONCENTRIC REGISTRATION TARGETS -->
  <g id="registration-targets">
    ${registrationMarks.join('\n')}
  </g>
</svg>
`.trim();
  }
}

export const impositionService = new ImpositionService();
