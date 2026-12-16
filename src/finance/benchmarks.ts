export type FilingStatus = "single" | "mfj";
export type StateId = "tx" | "fl" | "co" | "il" | "ca" | "ny";
export type Bracket = readonly [cap: number, rate: number];

export const STANDARD_DEDUCTION: Record<FilingStatus, number> = {
	single: 16_100,
	mfj: 32_200,
};

export const FICA = {
	ssRate: 0.062,
	ssWageBase: 184_500,
	medicareRate: 0.0145,
	additionalMedicareRate: 0.009,
	additionalMedicareThreshold: { single: 200_000, mfj: 250_000 } as Record<FilingStatus, number>,
} as const;

export const RETIREMENT_LIMITS_2026 = {
	k401Employee: 24_500,
	ira: 7_500,
} as const;

export const HSA_2026 = {
	selfLimit: 4_400,
	familyLimit: 8_750,
	hdhpMinDeductibleSelf: 1_700,
	hdhpMaxOopSelf: 8_500,
} as const;

export const FAMILY_TAX_2026 = {
	ctcMax: 2_200,
	ctcRefundableMax: 1_700,
	ctcPhaseout: { single: 200_000, mfj: 400_000 } as Record<FilingStatus, number>,
	dcfsaLimit: 7_500,
	roth529RolloverLifetime: 35_000,
} as const;

export const LTCG_BRACKETS_2026: Record<FilingStatus, readonly Bracket[]> = {
	single: [
		[49_450, 0],
		[545_500, 0.15],
		[Infinity, 0.2],
	],
	mfj: [
		[98_900, 0],
		[613_700, 0.15],
		[Infinity, 0.2],
	],
};

export const NIIT_2026 = {
	rate: 0.038,
	threshold: { single: 200_000, mfj: 250_000 } as Record<FilingStatus, number>,
	capitalLossOrdinaryCap: 3_000,
} as const;

export const SUPPLEMENTAL_WITHHOLDING_RATE = 0.22;

export const STUDENT_LOAN_RATE_2026 = 0.0652;
export const EITC_2026_SINGLE = { maxCredit: 664, phaseoutEnd: 19_540 } as const;

export const FEDERAL_BRACKETS: Record<FilingStatus, readonly Bracket[]> = {
	single: [
		[12_400, 0.1],
		[50_400, 0.12],
		[105_700, 0.22],
		[201_775, 0.24],
		[256_225, 0.32],
		[640_600, 0.35],
		[Infinity, 0.37],
	],
	mfj: [
		[24_800, 0.1],
		[100_800, 0.12],
		[211_400, 0.22],
		[403_550, 0.24],
		[512_450, 0.32],
		[768_700, 0.35],
		[Infinity, 0.37],
	],
};

export interface StateProfile {
	name: string;
	kind: "none" | "flat" | "progressive";
	stdDeduction: number;
	brackets: readonly Bracket[];
}

export const DEFAULT_STATE_PROFILE: StateProfile = {
	name: "California",
	kind: "progressive",
	stdDeduction: 5_540,
	brackets: [
		[10_756, 0.01],
		[25_499, 0.02],
		[40_245, 0.04],
		[55_866, 0.06],
		[70_606, 0.08],
		[360_659, 0.093],
		[432_787, 0.103],
		[721_314, 0.113],
		[Infinity, 0.123],
	],
};

// shortcut: simplified single-filer state schedules for side-by-side comparison
export const STATE_PROFILES = new Map<StateId, StateProfile>([
	["tx", { name: "Texas", kind: "none", stdDeduction: 0, brackets: [[Infinity, 0]] }],
	["fl", { name: "Florida", kind: "none", stdDeduction: 0, brackets: [[Infinity, 0]] }],
	["co", { name: "Colorado", kind: "flat", stdDeduction: 16_100, brackets: [[Infinity, 0.044]] }],
	["il", { name: "Illinois", kind: "flat", stdDeduction: 2_850, brackets: [[Infinity, 0.0495]] }],
	["ca", DEFAULT_STATE_PROFILE],
	[
		"ny",
		{
			name: "New York",
			kind: "progressive",
			stdDeduction: 8_000,
			brackets: [
				[8_500, 0.04],
				[11_700, 0.045],
				[13_900, 0.0525],
				[80_650, 0.055],
				[215_400, 0.06],
				[1_077_550, 0.0685],
				[5_000_000, 0.0965],
				[Infinity, 0.109],
			],
		},
	],
]);

export function parseStateId(raw: string, fallback: StateId = "ca"): StateId {
	return STATE_PROFILES.has(raw as StateId) ? (raw as StateId) : fallback;
}

interface PropertyTaxProfile {
	name: string;
	rate: number;
}

const DEFAULT_PROPERTY_TAX: PropertyTaxProfile = {
	name: "California (0.70%)",
	rate: 0.007,
};

const PROPERTY_TAX_STATES = new Map<string, PropertyTaxProfile>([
	["ca", DEFAULT_PROPERTY_TAX],
	["co", { name: "Colorado (0.51%)", rate: 0.0051 }],
	["us", { name: "US Average (0.99%)", rate: 0.0099 }],
	["tx", { name: "Texas (1.63%)", rate: 0.0163 }],
	["nj", { name: "New Jersey (2.23%)", rate: 0.0223 }],
]);

export function getPropertyTaxProfile(key: string): PropertyTaxProfile {
	return PROPERTY_TAX_STATES.get(key) ?? DEFAULT_PROPERTY_TAX;
}
