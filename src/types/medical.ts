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

export type VentilatorSupport = 'confirmed' | 'none' | 'unknown';

export type AnhuiCityId =
  | 'hefei'
  | 'wuhu'
  | 'bengbu'
  | 'huainan'
  | 'maanshan'
  | 'huaibei'
  | 'tongling'
  | 'anqing'
  | 'huangshan'
  | 'chuzhou'
  | 'fuyang'
  | 'suzhou_ah'
  | 'luan'
  | 'bozhou'
  | 'chizhou'
  | 'xuancheng';

export type CoverageTier = 'L1' | 'L2' | 'L3';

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
  ventilatorAdultInvasive?: VentilatorSupport;
  ventilatorPediatricInvasive?: VentilatorSupport;
  ventilatorNeonatal?: VentilatorSupport;
  ventilatorTransport?: VentilatorSupport;
  ventilatorNote?: string;
  snakebiteAntivenom?: VentilatorSupport;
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

export interface CrossProvinceCorridor {
  targetCity: string;
  travelTime: string;
  whenToUse: string;
  targetHospitals: string[];
}

export interface ProvinceCorridorSummary {
  id: string;
  name: string;
  sourceCities: AnhuiCityId[];
  targetCity: string;
  targetCityCoords: { lat: number; lng: number };
  travelTime: string;
  targetHospitals: string[];
  note: string;
}

export interface AnhuiL1Hospital {
  id: string;
  cityId: AnhuiCityId;
  cityName: string;
  district: string;
  name: string;
  aliases: string[];
  category: string;
  level: string;
  ownership: OwnershipType;
  ownershipDetail: string;
  commercialInsuranceNote: string;
  emergencyTier: EmergencyTier;
  address: string;
  phone: string;
  coordinates: { lat: number; lng: number };
  coordinatePrecision: 'exact' | 'approx_district';
  capabilities: HospitalCapabilities;
  canDo: string[];
  cannotDo: string[];
  transparencyFlag: TransparencyFlag;
  transparencyIssueDetail?: string;
  sources: SourceRef[];
  verificationLevel: VerificationLevel;
}

export interface CityRegistryEntry {
  cityId: AnhuiCityId;
  cityName: string;
  region: 'central' | 'anhui-north' | 'anhui-south' | 'anhui-central';
  populationWan: number;
  coverageTier: CoverageTier;
  l1HospitalsCount: number;
  totalInstitutionsCount: number;
  pediatricInvasiveVentilatorCount: number;
  picuCount: number;
  ecmoAdultCount: number;
  ecmoPediatricCount: number;
  snakebiteAntivenomCount: number;
  opaqueRiskCount: number;
  discrepancyWarningCount: number;
  dataUrl: string;
  roleSummary: string;
  crossProvinceCorridors: CrossProvinceCorridor[];
  claimStatus: 'completed_l3' | 'open_for_l2_l3';
  claimUrl: string;
}

export interface ProvinceRegistry {
  generatedAt: string;
  province: '安徽省';
  citiesTotal: number;
  litCitiesCount: number;
  totalL1Hospitals: number;
  totalPediatricVentilatorHospitals: number;
  totalPicuHospitals: number;
  totalEcmoAdultHospitals: number;
  totalEcmoPediatricHospitals: number;
  corridorsCount: number;
  cities: CityRegistryEntry[];
}

export interface AnhuiCityPayload {
  generatedAt: string;
  cityId: AnhuiCityId;
  cityName: string;
  region: 'central' | 'anhui-north' | 'anhui-south' | 'anhui-central';
  populationWan: number;
  coverageTier: CoverageTier;
  roleSummary: string;
  crossProvinceCorridors: CrossProvinceCorridor[];
  hospitals: AnhuiL1Hospital[];
}

export interface AnhuiProvinceOverviewPayload {
  generatedAt: string;
  province: '安徽省';
  summary: {
    citiesTotal: number;
    l1HospitalsTotal: number;
    pediatricVentilatorHospitals: number;
    picuHospitals: number;
    ecmoAdultHospitals: number;
    ecmoPediatricHospitals: number;
    snakebiteAntivenomHospitals: number;
    opaqueOrDiscrepancyHospitals: number;
  };
  corridors: ProvinceCorridorSummary[];
  hospitals: AnhuiL1Hospital[];
}
