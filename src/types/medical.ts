export type HefeiDistrict =
  | '蜀山区' | '政务区' | '高新区' | '经开区'
  | '包河区' | '滨湖新区' | '瑶海区' | '新站区'
  | '庐阳区' | '肥西县' | '肥东县' | '长丰县' | '庐江县' | '巢湖市';

export type OwnershipType =
  | 'public_gov'
  | 'public_hospital_managed'
  | 'state_enterprise'
  | 'private_nonprofit_minfei'
  | 'private_forprofit'
  | 'needs_verification';

export type EmergencyTier =
  | 'critical_center'
  | 'comprehensive_er'
  | 'specialty_er'
  | 'basic_clinic_only';

export type VerificationLevel = 'official' | 'public_report' | 'needs_verification';

export type TransparencyFlag = 'transparent_verified' | 'discrepancy_warning' | 'opaque_risk';

export type NightStatus =
  | 'confirmed_24h_full'
  | 'confirmed_24h_adult_only'
  | 'confirmed_24h_specialty'
  | 'confirmed_closed_at_night'
  | 'needs_phone_check';

export type TriageMode =
  | 'all'
  | 'pediatric_critical'
  | 'neonatal_nicu'
  | 'adult_critical'
  | 'night_pediatric'
  | 'community_only';

export interface SourceRef {
  label: string;
  url?: string;
}

export interface HospitalCapabilities {
  ecmoAdult?: boolean | 'unknown';
  ecmoPediatric?: boolean | 'unknown';
  picu?: boolean | 'unknown';
  nicu?: boolean | 'unknown';
  adultIcu?: boolean | 'unknown';
  pediatricEr24h?: boolean | 'unknown';
  adultEr24h?: boolean | 'unknown';
  chestPainCenter?: boolean;
  strokeCenter?: boolean;
  traumaCenter?: boolean;
  obstetricsEmergency?: boolean;
}

export interface NightDiagnostics {
  ct24h: boolean | 'needs_phone_check';
  lab24h: boolean | 'needs_phone_check';
  bloodBank24h: boolean | 'needs_phone_check';
  emergencySurgery24h: boolean | 'needs_phone_check';
}

export interface UnifiedInstitution {
  id: string;
  name: string;
  aliases: string[];
  district: HefeiDistrict;
  subdistrict: string;
  category: string;
  level: string;
  ownership: OwnershipType;
  ownershipDetail: string;
  commercialInsuranceNote: string;
  commercialInsuranceTier: 'likely_covered' | 'public_but_grade1' | 'private_high_risk' | 'check_policy';
  emergencyTier: EmergencyTier;
  address: string;
  phone: string;
  emergencyPhone?: string;
  canDo: string[];
  cannotDo: string[];
  confusionWarning?: string;
  fundingNote?: string;
  capabilities?: HospitalCapabilities;
  nightStatus?: NightStatus;
  nightAdultEr24h?: boolean | 'needs_phone_check';
  nightPediatricEr24h?: boolean | 'needs_phone_check';
  nightDiagnostics?: NightDiagnostics;
  nightNotes?: string;
  coordinates: { lat: number; lng: number };
  coordinatePrecision: 'exact' | 'approx_district';
  transparencyFlag: TransparencyFlag;
  transparencyIssueDetail?: string;
  creditCode?: string;
  sources: SourceRef[];
  verificationLevel: VerificationLevel;
}

export interface CompiledDataset {
  generatedAt: string;
  summary: {
    total: number;
    hospitalsCount: number;
    communityCount: number;
    exactCoordsCount: number;
    nightAuditCount: number;
    byOwnership: Record<string, number>;
    byVerificationLevel: Record<string, number>;
    byTransparencyFlag: Record<TransparencyFlag, number>;
    communityByDistrict: Array<{
      district: HefeiDistrict;
      total: number;
      publicGov: number;
      managed: number;
      stateEnterprise: number;
      minfei: number;
      needsVerification: number;
    }>;
  };
  institutions: UnifiedInstitution[];
  nightErCampuses: Array<{
    id: string;
    matchedInstitutionId?: string;
    name: string;
    district: string;
    level: string;
    ownership: string;
    nightStatus: NightStatus;
    adultEr24h: boolean | 'needs_phone_check';
    pediatricEr24h: boolean | 'needs_phone_check';
    nightDiagnostics: NightDiagnostics;
    nightSpecialtyType: string;
    erPhone: string;
    nightNotes: string;
    transparencyFlag?: TransparencyFlag;
    transparencyIssueDetail?: string;
    sources: SourceRef[];
  }>;
  specialtyEmergency: {
    criticalDisclaimer: string;
    pediatricSurgeryAndAirway: unknown[];
    rabiesClinics: unknown[];
    snakebiteAntivenom: unknown[];
    acutePoisoningAndHyperbaricOxygen: unknown[];
    severeBurns: unknown[];
    aedLookupChannels: unknown[];
  };
  pendingVerificationList: Array<{
    queryName: string;
    status: string;
    investigationSummary: string;
    likelyConfusionSources?: string[];
    requiredManualVerification?: string;
  }>;
}
