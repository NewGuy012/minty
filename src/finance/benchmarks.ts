export type FilingStatus = "single" | "mfj";
export type StateId = "tx" | "fl" | "co" | "il" | "ca" | "ny";
export type BenchmarkYear = 2026 | 2027;
export type Bracket = readonly [cap: number, rate: number];

export const BENCHMARK_YEARS: readonly BenchmarkYear[] = [2026, 2027];

interface StateProfile {
	name: string;
	kind: "none" | "flat" | "progressive";
	stdDeduction: Record<FilingStatus, number>;
	brackets: Record<FilingStatus, readonly Bracket[]>;
	exemptionPhaseoutAgi?: Record<FilingStatus, number>;
	surcharge?: { threshold: number; rate: number };
}

interface EitcRule {
	maxCredit: number;
	phaseInEnd: number;
	plateauEnd: number;
	phaseoutEnd: number;
}

interface TaxBenchmarks {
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
		solo401kTotal: number;
		ira: number;
		rothPhaseoutSingleStart: number;
		rothPhaseoutMfjStart: number;
	};
	selfEmployment: {
		seEarningsFactor: number;
		seFilingThreshold: number;
		form1099NecThreshold: number;
		qbiRate: number;
		qbiThresholdSingle: number;
		qbiPhaseoutRangeSingle: number;
		qbiMinDeduction: number;
		qbiMinActiveIncome: number;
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
		ctcEarnedIncomeFloor: number;
		ctcRefundableRate: number;
		ctcPhaseout: Record<FilingStatus, number>;
		dcfsaLimit: number;
		caDcfsaLimit: number;
	};
	saltCap: number;
	ltcgBrackets: Record<FilingStatus, readonly Bracket[]>;
	niit: {
		rate: number;
		threshold: Record<FilingStatus, number>;
		capitalLossOrdinaryCap: number;
	};
	supplementalWithholdingRate: number;
	supplementalHighRate: number;
	supplementalHighThreshold: number;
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
	additionalMedicareThreshold: { single: 200_000, mfj: 250_000 } as Record<
		FilingStatus,
		number
	>,
};

const SHARED_NIIT = {
	rate: 0.038,
	threshold: { single: 200_000, mfj: 250_000 } as Record<FilingStatus, number>,
	capitalLossOrdinaryCap: 3_000,
};

const SUPPLEMENTAL_WITHHOLDING_RATE = 0.22;
const SUPPLEMENTAL_HIGH_RATE = 0.37;
const SUPPLEMENTAL_HIGH_THRESHOLD = 1_000_000;
const ZERO_BRACKETS: readonly Bracket[] = [[Infinity, 0]];

const TX_PROFILE: StateProfile = {
	name: "Texas",
	kind: "none",
	stdDeduction: { single: 0, mfj: 0 },
	brackets: { single: ZERO_BRACKETS, mfj: ZERO_BRACKETS },
};
const FL_PROFILE: StateProfile = {
	name: "Florida",
	kind: "none",
	stdDeduction: { single: 0, mfj: 0 },
	brackets: { single: ZERO_BRACKETS, mfj: ZERO_BRACKETS },
};

// CA FTB 2026 Schedule X/Y + 1% Mental Health Services Tax above $1M; 2027 indexes in fall 2027.
const CA_PROFILE: StateProfile = {
	name: "California",
	kind: "progressive",
	stdDeduction: { single: 5_900, mfj: 11_800 },
	brackets: {
		single: [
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
		mfj: [
			[22_912, 0.01],
			[54_314, 0.02],
			[85_722, 0.04],
			[118_996, 0.06],
			[150_394, 0.08],
			[768_218, 0.093],
			[921_854, 0.103],
			[1_536_426, 0.113],
			[Infinity, 0.123],
		],
	},
	surcharge: { threshold: 1_000_000, rate: 0.01 },
};

const CO_2027_BRACKETS: readonly Bracket[] = [
	[25_000, 0.037],
	[100_000, 0.042],
	[500_000, 0.044],
	[750_000, 0.074],
	[1_000_000, 0.079],
	[Infinity, 0.084],
];

const BENCHMARKS_2026: TaxBenchmarks = {
	standardDeduction: {
		single: 16_100,
		mfj: 32_200,
	},
	fica: {
		...SHARED_FICA_BASE,
		ssWageBase: 184_500,
	},
	retirement: {
		k401Employee: 24_500,
		solo401kTotal: 72_000,
		ira: 7_500,
		rothPhaseoutSingleStart: 153_000,
		rothPhaseoutMfjStart: 242_000,
	},
	selfEmployment: {
		seEarningsFactor: 0.9235,
		seFilingThreshold: 400,
		form1099NecThreshold: 2_000,
		qbiRate: 0.2,
		qbiThresholdSingle: 201_750,
		qbiPhaseoutRangeSingle: 75_000,
		qbiMinDeduction: 400,
		qbiMinActiveIncome: 1_000,
	},
	hsa: {
		revProc: "Rev. Proc. 2025-19",
		selfLimit: 4_400,
		familyLimit: 8_750,
		hdhpMinDeductibleSelf: 1_700,
		hdhpMinDeductibleFamily: 3_400,
		hdhpMaxOopSelf: 8_500,
		hdhpMaxOopFamily: 17_000,
	},
	familyTax: {
		ctcMax: 2_200,
		ctcRefundableMax: 1_700,
		ctcEarnedIncomeFloor: 2_500,
		ctcRefundableRate: 0.15,
		ctcPhaseout: { single: 200_000, mfj: 400_000 },
		dcfsaLimit: 7_500,
		caDcfsaLimit: 5_000,
	},
	saltCap: 40_400,
	ltcgBrackets: {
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
	},
	niit: SHARED_NIIT,
	supplementalWithholdingRate: SUPPLEMENTAL_WITHHOLDING_RATE,
	supplementalHighRate: SUPPLEMENTAL_HIGH_RATE,
	supplementalHighThreshold: SUPPLEMENTAL_HIGH_THRESHOLD,
	studentLoanRate: 0.0652,
	eitc: {
		single: {
			maxCredit: 664,
			phaseInEnd: 8_680,
			plateauEnd: 10_860,
			phaseoutEnd: 19_540,
		},
		oneChild: {
			maxCredit: 4_427,
			phaseInEnd: 13_020,
			plateauEnd: 23_890,
			phaseoutEnd: 51_593,
		},
	},
	federalBrackets: {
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
	},
	defaultStateProfile: CA_PROFILE,
	// shortcut: omits NY supplemental tax recapture, CA SDI, and local city income taxes
	stateProfiles: new Map<StateId, StateProfile>([
		["tx", TX_PROFILE],
		["fl", FL_PROFILE],
		[
			"co",
			{
				name: "Colorado",
				kind: "flat",
				stdDeduction: { single: 16_100, mfj: 32_200 },
				brackets: { single: [[Infinity, 0.044]], mfj: [[Infinity, 0.044]] },
			},
		],
		[
			"il",
			{
				name: "Illinois",
				kind: "flat",
				stdDeduction: { single: 2_925, mfj: 5_850 },
				brackets: { single: [[Infinity, 0.0495]], mfj: [[Infinity, 0.0495]] },
				exemptionPhaseoutAgi: { single: 250_000, mfj: 500_000 },
			},
		],
		["ca", CA_PROFILE],
		[
			"ny",
			{
				name: "New York",
				kind: "progressive",
				stdDeduction: { single: 8_000, mfj: 16_050 },
				brackets: {
					single: [
						[8_500, 0.039],
						[11_700, 0.044],
						[13_900, 0.0515],
						[80_650, 0.054],
						[215_400, 0.059],
						[1_077_550, 0.0685],
						[5_000_000, 0.0965],
						[25_000_000, 0.103],
						[Infinity, 0.109],
					],
					mfj: [
						[17_150, 0.039],
						[23_600, 0.044],
						[27_900, 0.0515],
						[161_550, 0.054],
						[323_200, 0.059],
						[2_155_350, 0.0685],
						[5_000_000, 0.0965],
						[25_000_000, 0.103],
						[Infinity, 0.109],
					],
				},
			},
		],
	]),
};

const BENCHMARKS_2027: TaxBenchmarks = {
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
		solo401kTotal: 75_000,
		ira: 7_500,
		rothPhaseoutSingleStart: 158_000,
		rothPhaseoutMfjStart: 250_000,
	},
	selfEmployment: {
		seEarningsFactor: 0.9235,
		seFilingThreshold: 400,
		form1099NecThreshold: 2_100,
		qbiRate: 0.2,
		qbiThresholdSingle: 208_300,
		qbiPhaseoutRangeSingle: 75_000,
		qbiMinDeduction: 415,
		qbiMinActiveIncome: 1_030,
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
		ctcEarnedIncomeFloor: 2_500,
		ctcRefundableRate: 0.15,
		ctcPhaseout: { single: 200_000, mfj: 400_000 },
		dcfsaLimit: 7_500,
		caDcfsaLimit: 5_000,
	},
	saltCap: 40_804,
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
	supplementalHighRate: SUPPLEMENTAL_HIGH_RATE,
	supplementalHighThreshold: SUPPLEMENTAL_HIGH_THRESHOLD,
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
	defaultStateProfile: CA_PROFILE,
	// shortcut: omits NY supplemental tax recapture, CA SDI, and local city income taxes
	stateProfiles: new Map<StateId, StateProfile>([
		["tx", TX_PROFILE],
		["fl", FL_PROFILE],
		[
			"co",
			{
				// CO Amendment 87 applies identical bracket thresholds to Single and MFJ starting 2027.
				name: "Colorado",
				kind: "progressive",
				stdDeduction: { single: 16_600, mfj: 33_200 },
				brackets: { single: CO_2027_BRACKETS, mfj: CO_2027_BRACKETS },
			},
		],
		[
			"il",
			{
				name: "Illinois",
				kind: "flat",
				stdDeduction: { single: 3_025, mfj: 6_050 },
				brackets: { single: [[Infinity, 0.0495]], mfj: [[Infinity, 0.0495]] },
				exemptionPhaseoutAgi: { single: 250_000, mfj: 500_000 },
			},
		],
		["ca", CA_PROFILE],
		[
			"ny",
			{
				name: "New York",
				kind: "progressive",
				stdDeduction: { single: 8_000, mfj: 16_050 },
				brackets: {
					single: [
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
					mfj: [
						[17_150, 0.038],
						[23_600, 0.043],
						[27_900, 0.0505],
						[161_550, 0.053],
						[323_200, 0.058],
						[2_155_350, 0.0685],
						[5_000_000, 0.0965],
						[25_000_000, 0.103],
						[Infinity, 0.109],
					],
				},
			},
		],
	]),
};

export function getBenchmarks(year: BenchmarkYear = 2026): TaxBenchmarks {
	return year === 2027 ? BENCHMARKS_2027 : BENCHMARKS_2026;
}

export const STATE_IDS: readonly StateId[] = [
	"ca",
	"tx",
	"fl",
	"co",
	"il",
	"ny",
];

export const STATE_LABELS: Record<StateId, string> = {
	ca: "California",
	tx: "Texas",
	fl: "Florida",
	co: "Colorado",
	il: "Illinois",
	ny: "New York",
};

export function getStateSelectOptions(year: BenchmarkYear) {
	return [
		{ value: "ca", label: "California (progressive)" },
		{ value: "tx", label: "Texas (0% state tax)" },
		{ value: "fl", label: "Florida (0% state tax)" },
		{
			value: "co",
			label: year === 2027 ? "Colorado (3.7%–8.4%)" : "Colorado (4.4% flat)",
		},
		{ value: "il", label: "Illinois (4.95% flat)" },
		{ value: "ny", label: "New York (progressive)" },
	];
}

export function parseStateId(raw: string, fallback: StateId = "ca"): StateId {
	return BENCHMARKS_2026.stateProfiles.has(raw as StateId)
		? (raw as StateId)
		: fallback;
}

interface PropertyTaxProfile {
	name: string;
	rate: number;
}

const DEFAULT_PROPERTY_TAX: PropertyTaxProfile = {
	name: "California (0.70% eff. avg)",
	rate: 0.007,
};

const PROPERTY_TAX_STATES = new Map<string, PropertyTaxProfile>([
	["ca", DEFAULT_PROPERTY_TAX],
	["co", { name: "Colorado (0.50%)", rate: 0.005 }],
	["fl", { name: "Florida (0.78%)", rate: 0.0078 }],
	["us", { name: "US Average (0.90%)", rate: 0.009 }],
	["ny", { name: "New York (1.30%)", rate: 0.013 }],
	["tx", { name: "Texas (1.40%)", rate: 0.014 }],
	["il", { name: "Illinois (1.88%)", rate: 0.0188 }],
	["nj", { name: "New Jersey (1.88%)", rate: 0.0188 }],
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
