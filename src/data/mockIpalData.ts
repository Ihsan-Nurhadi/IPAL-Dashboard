import { IpalUnitId, IpalUnitMeta } from '../types/ipal';
import { ParameterKey } from '../types/sparing';

/**
 * Unit-unit IPAL Pabrik Tekstil dipetakan langsung dari denah aerial kompleks IPAL:
 * - Gerbang & Bak Awal (Kiri Bawah) -> Inlet & Screening
 * - 2 Tangki Silinder Tertutup Besar (Kanan Atas) -> Ekualisasi & Sludge Holding
 * - Tangki Putih Kecil + Pit (Kanan Tengah) -> Koagulasi & Dosing Kimia
 * - 2 Bak Oval Racetrack (Kiri Atas & Kanan Bawah) -> Bak Aerasi / Oxidation Ditch 1 & 2
 * - 2 Bak Bundar + Bridge Scraper (Atas Tengah & Kanan Tengah) -> Secondary Clarifier 1 & 2
 * - Gedung Atap Terakota (Tengah) -> Control Room, Lab & Blower House
 * - Saluran Terbuka & Sungai (Kanan Bawah) -> Outlet & Stasiun SPARING-01
 */
export const IPAL_UNITS: IpalUnitMeta[] = [
  {
    id: 'inlet',
    stageOrder: 1,
    code: 'UNIT-01',
    nameId: 'Inlet & Bar Screen Limbah Tekstil',
    nameEn: 'Textile Influent & Bar Screen',
    shortLabelId: 'Inlet',
    shortLabelEn: 'Inlet',
    processTypeId: 'Pra-Pengolahan Fisik',
    processTypeEn: 'Physical Pre-Treatment',
    descriptionId:
      'Titik masuk limbah cair proses pencelupan dan pencucian tekstil. Penyaringan serat kasar dan pemantauan beban awal.',
    descriptionEn:
      'Entry point for textile dyeing and washing effluent. Coarse fiber screening and raw load monitoring.',
    status: 'active',
    stageMultipliers: { cod: 4.85, tss: 4.1, nh3n: 2.65 },
    phOffset: 1.45,
    debitFactor: 1.04,
  },
  {
    id: 'equalization',
    stageOrder: 2,
    code: 'UNIT-02',
    nameId: 'Tangki Ekualisasi Utama',
    nameEn: 'Main Equalization Tank',
    shortLabelId: 'Ekualisasi',
    shortLabelEn: 'Equalization',
    processTypeId: 'Homogenisasi Beban & Debit',
    processTypeEn: 'Flow & Load Homogenization',
    descriptionId:
      'Tangki silinder tertutup untuk menstabilkan fluktuasi debit, warna, pH, dan konsentrasi COD limbah tekstil sebelum pengolahan kimia.',
    descriptionEn:
      'Enclosed cylindrical tank stabilizing flow, dye color, pH, and COD load fluctuations prior to chemical dosing.',
    status: 'active',
    stageMultipliers: { cod: 4.35, tss: 3.7, nh3n: 2.4 },
    phOffset: 1.05,
    debitFactor: 1.02,
  },
  {
    id: 'chemical',
    stageOrder: 3,
    code: 'UNIT-03',
    nameId: 'Unit Koagulasi & Netralisasi',
    nameEn: 'Coagulation & Neutralization Unit',
    shortLabelId: 'Kimia',
    shortLabelEn: 'Chemical',
    processTypeId: 'Pengolahan Kimia',
    processTypeEn: 'Chemical Treatment',
    descriptionId:
      'Penyesuaian pH (netralisasi) dan pengikatan zat warna tekstil serta padatan tersuspensi sebelum memasuki bak biologi.',
    descriptionEn:
      'pH neutralization and dye/suspended solid coagulation before biological treatment.',
    status: 'active',
    stageMultipliers: { cod: 3.1, tss: 2.45, nh3n: 2.05 },
    phOffset: 0.35,
    debitFactor: 1.02,
  },
  {
    id: 'aeration_1',
    stageOrder: 4,
    code: 'UNIT-04A',
    nameId: 'Bak Aerasi Oxidation Ditch 1',
    nameEn: 'Oxidation Ditch Aeration Basin 1',
    shortLabelId: 'Aerasi 1',
    shortLabelEn: 'Aeration 1',
    processTypeId: 'Pengolahan Biologi Aerobik (Jalur A)',
    processTypeEn: 'Aerobic Biological Treatment (Line A)',
    descriptionId:
      'Bak sirkulasi oval (racetrack) Jalur A untuk penguraian organik COD dan amonia (NH3-N) limbah tekstil oleh mikroorganisme.',
    descriptionEn:
      'Line A racetrack oxidation ditch degrading textile organic COD and ammonia (NH3-N) via aerobic biomass.',
    status: 'active',
    stageMultipliers: { cod: 1.85, tss: 2.15, nh3n: 1.45 },
    phOffset: 0.15,
    debitFactor: 0.51,
  },
  {
    id: 'aeration_2',
    stageOrder: 5,
    code: 'UNIT-04B',
    nameId: 'Bak Aerasi Oxidation Ditch 2',
    nameEn: 'Oxidation Ditch Aeration Basin 2',
    shortLabelId: 'Aerasi 2',
    shortLabelEn: 'Aeration 2',
    processTypeId: 'Pengolahan Biologi Aerobik (Jalur B)',
    processTypeEn: 'Aerobic Biological Treatment (Line B)',
    descriptionId:
      'Bak sirkulasi oval (racetrack) Jalur B yang beroperasi paralel menjaga kapasitas olah stabil saat beban produksi tekstil puncak.',
    descriptionEn:
      'Line B racetrack oxidation ditch operating in parallel to handle peak textile production loads.',
    status: 'active',
    stageMultipliers: { cod: 1.78, tss: 2.05, nh3n: 1.4 },
    phOffset: 0.12,
    debitFactor: 0.5,
  },
  {
    id: 'clarifier_1',
    stageOrder: 6,
    code: 'UNIT-05A',
    nameId: 'Secondary Clarifier 1',
    nameEn: 'Secondary Clarifier 1',
    shortLabelId: 'Clarifier 1',
    shortLabelEn: 'Clarifier 1',
    processTypeId: 'Sedimentasi Sekunder (Jalur A)',
    processTypeEn: 'Secondary Sedimentation (Line A)',
    descriptionId:
      'Bak pengendapan bundar dengan rotating bridge scraper untuk memisahkan flok lumpur aktif dari air olahan jernih Jalur A.',
    descriptionEn:
      'Circular sedimentation basin with rotating bridge scraper separating activated sludge flocs from Line A clarified water.',
    status: 'active',
    stageMultipliers: { cod: 1.12, tss: 1.18, nh3n: 1.08 },
    phOffset: 0.04,
    debitFactor: 0.5,
  },
  {
    id: 'clarifier_2',
    stageOrder: 7,
    code: 'UNIT-05B',
    nameId: 'Secondary Clarifier 2',
    nameEn: 'Secondary Clarifier 2',
    shortLabelId: 'Clarifier 2',
    shortLabelEn: 'Clarifier 2',
    processTypeId: 'Sedimentasi Sekunder (Jalur B)',
    processTypeEn: 'Secondary Sedimentation (Line B)',
    descriptionId:
      'Bak pengendapan bundar Jalur B dengan pelimpah V-notch weir menuju saluran pengumpul effluent sebelum titik SPARING.',
    descriptionEn:
      'Line B circular clarifier with V-notch weir discharging clarified effluent toward the SPARING compliance channel.',
    status: 'active',
    stageMultipliers: { cod: 1.08, tss: 1.12, nh3n: 1.05 },
    phOffset: 0.02,
    debitFactor: 0.5,
  },
  {
    id: 'sludge',
    stageOrder: 8,
    code: 'UNIT-06',
    nameId: 'Tangki Penampungan Lumpur (Sludge Holding)',
    nameEn: 'Sludge Holding Tank',
    shortLabelId: 'Sludge',
    shortLabelEn: 'Sludge',
    processTypeId: 'Penanganan Lumpur',
    processTypeEn: 'Sludge Management',
    descriptionId:
      'Tangki silinder penampungan lumpur berlebih (WAS) dari kedua Clarifier sebelum proses pengentalan dan pengeringan.',
    descriptionEn:
      'Cylindrical holding tank collecting waste activated sludge (WAS) from both clarifiers prior to dewatering.',
    status: 'active',
    stageMultipliers: { cod: 2.9, tss: 5.2, nh3n: 1.8 },
    phOffset: -0.1,
    debitFactor: 0.08,
  },
  {
    id: 'control_building',
    stageOrder: 9,
    code: 'CTRL-01',
    nameId: 'Gedung Kontrol, Lab & Rumah Blower',
    nameEn: 'Control Building, Lab & Blower House',
    shortLabelId: 'Gedung Kontrol',
    shortLabelEn: 'Control Bldg',
    processTypeId: 'Pusat Operasi & Utilitas',
    processTypeEn: 'Operations & Utility Center',
    descriptionId:
      'Pusat pemantauan operator IPAL tekstil, panel distribusi daya, blower udara aerasi, dan laboratorium uji kualitas air.',
    descriptionEn:
      'Textile WWTP operator monitoring center, power distribution panels, aeration blowers, and water quality lab.',
    status: 'active',
    stageMultipliers: { cod: 1, tss: 1, nh3n: 1 },
    phOffset: 0,
    debitFactor: 1,
  },
  {
    id: 'sparing_outlet',
    stageOrder: 10,
    code: 'SPARING-01',
    nameId: 'Saluran Outlet & Stasiun SPARING',
    nameEn: 'Effluent Outlet & SPARING Station',
    shortLabelId: 'Outlet SPARING',
    shortLabelEn: 'SPARING Outlet',
    processTypeId: 'Titik Kepatuhan Baku Mutu (KLHK)',
    processTypeEn: 'Regulatory Compliance Point',
    descriptionId:
      'Titik pelepasan akhir air olahan menuju badan sungai yang dipantau terus-menerus oleh sensor online SPARING (pH, COD, TSS, NH3-N, Debit).',
    descriptionEn:
      'Final treated effluent discharge into the receiving river monitored continuously by SPARING online sensors.',
    status: 'active',
    stageMultipliers: { cod: 1, tss: 1, nh3n: 1 },
    phOffset: 0,
    debitFactor: 1,
  },
];

export function getUnitMeta(unitId: IpalUnitId): IpalUnitMeta | undefined {
  if (unitId === 'all') return undefined;
  return IPAL_UNITS.find((u) => u.id === unitId);
}

/**
 * Menghitung pembacaan 5 parameter SPARING (tanpa parameter tambahan)
 * pada unit tertentu berdasarkan nilai live Outlet SPARING.
 */
export function computeUnitSparingValues(
  unitId: IpalUnitId,
  outletValues: Record<ParameterKey, number>
): Record<ParameterKey, number> {
  const meta = getUnitMeta(unitId);
  if (!meta || unitId === 'sparing_outlet' || unitId === 'control_building') {
    return outletValues;
  }

  return {
    ph: Number(Math.min(11.5, Math.max(4.5, outletValues.ph + meta.phOffset)).toFixed(2)),
    cod: Number((outletValues.cod * meta.stageMultipliers.cod).toFixed(1)),
    tss: Number((outletValues.tss * meta.stageMultipliers.tss).toFixed(1)),
    nh3n: Number((outletValues.nh3n * meta.stageMultipliers.nh3n).toFixed(2)),
    debit: Number((outletValues.debit * meta.debitFactor).toFixed(2)),
  };
}

/**
 * Menghitung persentase efisiensi penyisihan (Removal Efficiency %) dari Inlet ke Outlet SPARING.
 */
export function computeRemovalEfficiency(
  outletValues: Record<ParameterKey, number>
): Record<'cod' | 'tss' | 'nh3n', number> {
  const inlet = computeUnitSparingValues('inlet', outletValues);
  const calc = (inVal: number, outVal: number) =>
    inVal > 0 ? Number((((inVal - outVal) / inVal) * 100).toFixed(1)) : 0;

  return {
    cod: calc(inlet.cod, outletValues.cod),
    tss: calc(inlet.tss, outletValues.tss),
    nh3n: calc(inlet.nh3n, outletValues.nh3n),
  };
}
