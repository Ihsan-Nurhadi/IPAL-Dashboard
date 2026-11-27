import { ParameterKey } from './sparing';

export type IpalUnitId =
  | 'all'
  | 'inlet'
  | 'equalization'
  | 'chemical'
  | 'aeration_1'
  | 'aeration_2'
  | 'clarifier_1'
  | 'clarifier_2'
  | 'sludge'
  | 'control_building'
  | 'sparing_outlet';

export type IpalUnitStatus = 'active' | 'standby' | 'warning';

export interface IpalUnitMeta {
  id: Exclude<IpalUnitId, 'all'>;
  stageOrder: number;
  code: string;
  nameId: string;
  nameEn: string;
  shortLabelId: string;
  shortLabelEn: string;
  processTypeId: string;
  processTypeEn: string;
  descriptionId: string;
  descriptionEn: string;
  status: IpalUnitStatus;
  /** Factor relative to outlet SPARING values to model textile wastewater reduction across stages */
  stageMultipliers: Record<Exclude<ParameterKey, 'ph' | 'debit'>, number>;
  /** pH shift relative to outlet SPARING pH (e.g. textile influent tends to be alkaline before neutralization) */
  phOffset: number;
  /** Debit factor relative to outlet SPARING flow */
  debitFactor: number;
}
