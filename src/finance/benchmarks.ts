export type FilingStatus = "single" | "mfj";
export type StateId = "tx" | "fl" | "co" | "il" | "ca" | "ny";
export type BenchmarkYear = 2026 | 2027;
export type Bracket = readonly [cap: number, rate: number];

export const BENCHMARK_YEARS: readonly BenchmarkYear[] = [2026, 2027];

export interface StateProfile {
	name: string;
	kind: "none" | "flat" | "progressive";
	stdDeduction: number;
	brackets: readonly Bracket[];
}

interface EitcRule {
	maxCredit: number;
	phaseInEnd: number;
	plateauEnd: number;
	phaseoutEnd: number;
}

export interface TaxBenchmarks {
	year: BenchmarkYear;
	standardDeduction: Record<FilingStatus, number>;
	fica: {
		ssRate: number;
		ssWageBase: number;
		medicareRate: number;
		additionalMedicareRate: number;
		additionalMedicareThreshold: Record<FilingStatus, number>;
	};
	retirement: {
		k401Employee: number;
		ira: number;
		rothPhaseoutSingleStart: number;
	};
	hsa: {
		revProc: string;
		selfLimit: number;
		familyLimit: number;
		hdhpMinDeductibleSelf: number;
		hdhpMinDeductibleFamily: number;
		hdhpMaxOopSelf: number;
		hdhpMaxOopFamily: number;
	};
	familyTax: {
		ctcMax: number;
		ctcRefundableMax: number;
		ctcPhaseout: Record<FilingStatus, number>;
		dcfsaLimit: number;
		roth529RolloverLifetime: number;
	};
	ltcgBrackets: Record<FilingStatus, readonly Bracket[]>;
	niit: {
		rate: number;
		threshold: Record<FilingStatus, number>;
		capitalLossOrdinaryCap: number;
	};
	supplementalWithholdingRate: number;
	studentLoanRate: number;
	eitc: {
		single: EitcRule;
		oneChild: EitcRule;
	};
	federalBrackets: Record<FilingStatus, readonly Bracket[]>;
	defaultStateProfile: StateProfile;
	stateProfiles: Map<StateId, StateProfile>;
}

const SHARED_FICA_BASE = {
	ssRate: 0.062,
	medicareRate: 0.0145,
	additionalMedicareRate: 0.009,
	additionalMedicareThreshold: { single: 200_000, mfj: 250_000 } as Record<FilingStatus, number>,
};

const SHARED_NIIT = {
	rate: 0.038,
	threshold: { single: 200_000, mfj: 250_000 } as Record<FilingStatus, number>,
	capitalLossOrdinaryCap: 3_000,
};

export const STANDARD_DEDUCTION: Record<FilingStatus, number> = {
	single: 16_100,
	mfj: 32_200,
};

export const FICA = {
	...SHARED_FICA_BASE,
	ssWageBase: 184_500,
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

export const NIIT_2026 = SHARED_NIIT;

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

export const BENCHMARKS_2026: TaxBenchmarks = {
	year: 2026,
	standardDeduction: STANDARD_DEDUCTION,
	fica: FICA,
	retirement: {
		...RETIREMENT_LIMITS_2026,
		rothPhaseoutSingleStart: 153_000,
	},
	hsa: {
		revProc: "Rev. Proc. 2025-19",
		...HSA_2026,
		hdhpMinDeductibleFamily: 3_400,
		hdhpMaxOopFamily: 17_000,
	},
	familyTax: FAMILY_TAX_2026,
	ltcgBrackets: LTCG_BRACKETS_2026,
	niit: NIIT_2026,
	supplementalWithholdingRate: SUPPLEMENTAL_WITHHOLDING_RATE,
	studentLoanRate: STUDENT_LOAN_RATE_2026,
	eitc: {
		single: {
			maxCredit: EITC_2026_SINGLE.maxCredit,
			phaseInEnd: 8_750,
			plateauEnd: 10_620,
			phaseoutEnd: EITC_2026_SINGLE.phaseoutEnd,
		},
		oneChild: {
			maxCredit: 4_427,
			phaseInEnd: 12_730,
			plateauEnd: 23_350,
			phaseoutEnd: 51_593,
		},
	},
	federalBrackets: FEDERAL_BRACKETS,
	defaultStateProfile: DEFAULT_STATE_PROFILE,
	stateProfiles: STATE_PROFILES,
};

const CA_2027_PROFILE: StateProfile = {
	name: "California",
	kind: "progressive",
	// shortcut: latest published CA FTB indexed schedule (2026 FTB; 2027 indexes in fall 2027)
	stdDeduction: 5_900,
	brackets: [
		[11_456, 0.01],
		[27_157, 0.02],
		[42_861, 0.04],
		[59_498, 0.06],
		[75_197, 0.08],
		[384_109, 0.093],
		[460_927, 0.103],
		[768_213, 0.113],
		[Infinity, 0.123],
	],
};

export const BENCHMARKS_2027: TaxBenchmarks = {
	year: 2027,
	standardDeduction: {
		single: 16_600,
		mfj: 33_200,
	},
	fica: {
		...SHARED_FICA_BASE,
		ssWageBase: 192_300,
	},
	retirement: {
		k401Employee: 25_500,
		ira: 7_500,
		rothPhaseoutSingleStart: 158_000,
	},
	hsa: {
		revProc: "Rev. Proc. 2026-24",
		selfLimit: 4_500,
		familyLimit: 9_000,
		hdhpMinDeductibleSelf: 1_750,
		hdhpMinDeductibleFamily: 3_500,
		hdhpMaxOopSelf: 8_700,
		hdhpMaxOopFamily: 17_400,
	},
	familyTax: {
		ctcMax: 2_300,
		ctcRefundableMax: 1_800,
		ctcPhaseout: { single: 200_000, mfj: 400_000 },
		dcfsaLimit: 7_500,
		roth529RolloverLifetime: 35_000,
	},
	ltcgBrackets: {
		single: [
			[51_050, 0],
			[563_200, 0.15],
			[Infinity, 0.2],
		],
		mfj: [
			[102_100, 0],
			[633_600, 0.15],
			[Infinity, 0.2],
		],
	},
	niit: SHARED_NIIT,
	supplementalWithholdingRate: SUPPLEMENTAL_WITHHOLDING_RATE,
	// 2026–2027 academic year undergrad Direct rate (July 1, 2026–June 30, 2027)
	studentLoanRate: 0.0652,
	eitc: {
		single: {
			maxCredit: 685,
			phaseInEnd: 8_960,
			plateauEnd: 11_210,
			phaseoutEnd: 20_164,
		},
		oneChild: {
			maxCredit: 4_573,
			phaseInEnd: 13_450,
			plateauEnd: 24_660,
			phaseoutEnd: 53_277,
		},
	},
	federalBrackets: {
		single: [
			[12_800, 0.1],
			[52_025, 0.12],
			[109_125, 0.22],
			[208_325, 0.24],
			[264_550, 0.32],
			[661_375, 0.35],
			[Infinity, 0.37],
		],
		mfj: [
			[25_600, 0.1],
			[104_050, 0.12],
			[218_250, 0.22],
			[416_650, 0.24],
			[529_100, 0.32],
			[793_650, 0.35],
			[Infinity, 0.37],
		],
	},
	defaultStateProfile: CA_2027_PROFILE,
	stateProfiles: new Map<StateId, StateProfile>([
		["tx", { name: "Texas", kind: "none", stdDeduction: 0, brackets: [[Infinity, 0]] }],
		["fl", { name: "Florida", kind: "none", stdDeduction: 0, brackets: [[Infinity, 0]] }],
		[
			"co",
			{
				name: "Colorado",
				kind: "progressive",
				stdDeduction: 16_600,
				brackets: [
					[25_000, 0.037],
					[100_000, 0.042],
					[500_000, 0.044],
					[750_000, 0.074],
					[1_000_000, 0.079],
					[Infinity, 0.084],
				],
			},
		],
		// shortcut: latest published IDOR allowance; 2027 IL-700-T pending
		["il", { name: "Illinois", kind: "flat", stdDeduction: 2_925, brackets: [[Infinity, 0.0495]] }],
		["ca", CA_2027_PROFILE],
		[
			"ny",
			{
				name: "New York",
				kind: "progressive",
				stdDeduction: 8_000,
				brackets: [
					[8_500, 0.038],
					[11_700, 0.043],
					[13_900, 0.0505],
					[80_650, 0.053],
					[215_400, 0.058],
					[1_077_550, 0.0685],
					[5_000_000, 0.0965],
					[25_000_000, 0.103],
					[Infinity, 0.109],
				],
			},
		],
	]),
};

export function getBenchmarks(year: BenchmarkYear = 2026): TaxBenchmarks {
	return year === 2027 ? BENCHMARKS_2027 : BENCHMARKS_2026;
}

export const STATE_IDS: readonly StateId[] = ["ca", "tx", "fl", "co", "il", "ny"];

export const STATE_LABELS: Record<StateId, string> = {
	ca: "California",
	tx: "Texas",
	fl: "Florida",
	co: "Colorado",
	il: "Illinois",
	ny: "New York",
};

export const STATE_ABBREV: Record<StateId, string> = {
	ca: "CA",
	tx: "TX",
	fl: "FL",
	co: "CO",
	il: "IL",
	ny: "NY",
};

export function getStateSelectOptions(year: BenchmarkYear) {
	return [
		{ value: "ca", label: "California (progressive)" },
		{ value: "tx", label: "Texas (0% state tax)" },
		{ value: "fl", label: "Florida (0% state tax)" },
		{ value: "co", label: year === 2027 ? "Colorado (3.7%–8.4%)" : "Colorado (4.4% flat)" },
		{ value: "il", label: "Illinois (4.95% flat)" },
		{ value: "ny", label: "New York (progressive)" },
	];
}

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
	["fl", { name: "Florida (0.78%)", rate: 0.0078 }],
	["us", { name: "US Average (0.99%)", rate: 0.0099 }],
	["ny", { name: "New York (1.40%)", rate: 0.014 }],
	["tx", { name: "Texas (1.63%)", rate: 0.0163 }],
	["il", { name: "Illinois (2.01%)", rate: 0.0201 }],
	["nj", { name: "New Jersey (2.23%)", rate: 0.0223 }],
]);

export function getPropertyTaxProfile(key: string): PropertyTaxProfile {
	return PROPERTY_TAX_STATES.get(key) ?? DEFAULT_PROPERTY_TAX;
}

export function getPropertyTaxSelectOptions() {
	return Array.from(PROPERTY_TAX_STATES, ([value, profile]) => ({
		value,
		label: profile.name,
	}));
}
