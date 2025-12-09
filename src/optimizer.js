/**
 * IPO Allotment Optimizer Algorithm v7 - FINAL
 * 
 * KEY DIFFERENCES BY IPO TYPE:
 * - MAINBOARD: All categories use LOTTERY system (maximize applications)
 * - SME: Retail = LOTTERY, HNI = PROPORTIONATE (consolidate capital)
 */

// SEBI Fixed Constants
const RETAIL_MAX = 200000;        // ₹2 lakh - maximum for Retail category
const HNI_SMALL_MIN = 200000;     // ₹2 lakh - minimum for sHNI
const HNI_SMALL_MAX = 1000000;    // ₹10 lakh - maximum for sHNI
const HNI_BIG_MIN = 1000000;      // ₹10 lakh - minimum for bHNI

/**
 * Main optimizer function - routes to Mainboard or SME branch
 */
export function optimizeIPOAllocation({
    totalCapital,
    numDemats,
    ipoType,
    lotValue,
    retailSubscription,
    hniSmallSubscription,
    hniBigSubscription
}) {
    if (ipoType === 'mainboard') {
        return optimizeMainboard({
            totalCapital,
            numDemats,
            lotValue,
            retailSubscription,
            hniSmallSubscription,
            hniBigSubscription
        });
    } else {
        return optimizeSME({
            totalCapital,
            numDemats,
            lotValue,
            retailSubscription,
            hniSmallSubscription,
            hniBigSubscription
        });
    }
}

/**
 * ================================================================================
 * BRANCH A: MAINBOARD IPO (All categories use LOTTERY)
 * ================================================================================
 */
function optimizeMainboard({
    totalCapital,
    numDemats,
    lotValue,
    retailSubscription,
    hniSmallSubscription,
    hniBigSubscription
}) {
    // VALIDATION: Check for invalid or missing subscription data
    if (!retailSubscription || retailSubscription <= 0 ||
        !hniSmallSubscription || hniSmallSubscription <= 0 ||
        !hniBigSubscription || hniBigSubscription <= 0) {
        return {
            success: false,
            error: 'INVALID_SUBSCRIPTION_DATA',
            message: 'This IPO has missing or invalid subscription data. Please select an IPO with complete subscription information.'
        };
    }

    // STEP M1: Calculate winning probabilities
    const retailProb = 1 / retailSubscription;
    const hniSmallProb = 1 / hniSmallSubscription;
    const hniBigProb = 1 / hniBigSubscription;

    // STEP M2: Define costs (use MINIMUM to maximize lottery tickets)
    const retailCost = lotValue;
    const hniSmallCost = HNI_SMALL_MIN;
    const hniBigCost = HNI_BIG_MIN;

    // STEP M3: Initialize variables
    let remainingCapital = totalCapital;
    let remainingDemats = numDemats;
    let guaranteedAllotments = 0;

    let finalRetailApps = 0;
    let finalHniSmallApps = 0;
    let finalHniBigApps = 0;

    // Category status
    const categoryStatus = {
        retailGuaranteed: retailProb >= 1.0,
        hniSmallGuaranteed: hniSmallProb >= 1.0,
        hniBigGuaranteed: hniBigProb >= 1.0
    };

    // STEP M4: Claim practically guaranteed allotments first
    if (categoryStatus.hniBigGuaranteed && remainingCapital >= hniBigCost && remainingDemats > 0) {
        const maxBhni = Math.min(remainingDemats, Math.floor(remainingCapital / hniBigCost));
        finalHniBigApps = maxBhni;
        guaranteedAllotments += maxBhni;
        remainingCapital -= maxBhni * hniBigCost;
        remainingDemats -= maxBhni;
    }

    if (categoryStatus.hniSmallGuaranteed && remainingCapital >= hniSmallCost && remainingDemats > 0) {
        const maxShni = Math.min(remainingDemats, Math.floor(remainingCapital / hniSmallCost));
        finalHniSmallApps = maxShni;
        guaranteedAllotments += maxShni;
        remainingCapital -= maxShni * hniSmallCost;
        remainingDemats -= maxShni;
    }

    if (categoryStatus.retailGuaranteed && remainingCapital >= retailCost && remainingDemats > 0) {
        const maxRetail = Math.min(remainingDemats, Math.floor(remainingCapital / retailCost));
        finalRetailApps = maxRetail;
        guaranteedAllotments += maxRetail;
        remainingCapital -= maxRetail * retailCost;
        remainingDemats -= maxRetail;
    }

    // STEP M5: Optimize remaining resources (brute force)
    const includeRetail = !categoryStatus.retailGuaranteed;
    const includeHniSmall = !categoryStatus.hniSmallGuaranteed;
    const includeHniBig = !categoryStatus.hniBigGuaranteed;

    const cappedRetailProb = Math.min(retailProb, 1.0);
    const cappedHniSmallProb = Math.min(hniSmallProb, 1.0);
    const cappedHniBigProb = Math.min(hniBigProb, 1.0);

    const maxRetail = includeRetail ? Math.min(remainingDemats, Math.floor(remainingCapital / retailCost)) : 0;
    const maxHniSmall = includeHniSmall ? Math.min(remainingDemats, Math.floor(remainingCapital / hniSmallCost)) : 0;
    const maxHniBig = includeHniBig ? Math.min(remainingDemats, Math.floor(remainingCapital / hniBigCost)) : 0;

    let bestEV = -1;
    let bestCapitalDeployed = -1;
    let bestCombination = { r: 0, hs: 0, hb: 0 };
    let allCombinations = [];

    for (let r = 0; r <= maxRetail; r++) {
        for (let hs = 0; hs <= maxHniSmall; hs++) {
            for (let hb = 0; hb <= maxHniBig; hb++) {
                const totalDematsUsed = r + hs + hb;
                if (totalDematsUsed > remainingDemats) continue;

                const totalCost = (r * retailCost) + (hs * hniSmallCost) + (hb * hniBigCost);
                if (totalCost > remainingCapital) continue;

                const ev = (r * cappedRetailProb) + (hs * cappedHniSmallProb) + (hb * cappedHniBigProb);

                allCombinations.push({ r, hs, hb, totalCost, ev });

                if (ev > bestEV || (ev === bestEV && totalCost > bestCapitalDeployed)) {
                    bestEV = ev;
                    bestCapitalDeployed = totalCost;
                    bestCombination = { r, hs, hb };
                }
            }
        }
    }

    // STEP M6: Combine results
    finalRetailApps += bestCombination.r;
    finalHniSmallApps += bestCombination.hs;
    finalHniBigApps += bestCombination.hb;

    const totalCapitalDeployed =
        (finalRetailApps * retailCost) +
        (finalHniSmallApps * hniSmallCost) +
        (finalHniBigApps * hniBigCost);

    // Calculate total expected
    let totalExpected = 0;
    totalExpected += categoryStatus.retailGuaranteed ? finalRetailApps : finalRetailApps * retailProb;
    totalExpected += categoryStatus.hniSmallGuaranteed ? finalHniSmallApps : finalHniSmallApps * hniSmallProb;
    totalExpected += categoryStatus.hniBigGuaranteed ? finalHniBigApps : finalHniBigApps * hniBigProb;

    const dematsUsed = finalRetailApps + finalHniSmallApps + finalHniBigApps;

    // Generate warnings
    const warnings = generateWarnings({
        unusedCapital: totalCapital - totalCapitalDeployed,
        totalCapital,
        dematsUnused: numDemats - dematsUsed,
        ipoType: 'mainboard',
        guaranteedAllotments,
        expectedAllotments: totalExpected
    });

    return {
        success: true,
        ipoType: 'mainboard',
        strategyName: 'LOTTERY_OPTIMIZATION',
        recommendation: {
            retailApplications: finalRetailApps,
            hniSmallApplications: finalHniSmallApps,
            hniBigApplications: finalHniBigApps,
            hniSmallAmount: finalHniSmallApps * hniSmallCost,
            hniBigAmount: finalHniBigApps * hniBigCost,
            totalCapitalDeployed,
            unusedCapital: totalCapital - totalCapitalDeployed,
            capitalUtilizationPercent: (totalCapitalDeployed / totalCapital) * 100,
            dematsUsed,
            dematsUnused: numDemats - dematsUsed,
            guaranteedAllotments,
            expectedAllotments: totalExpected,
            breakdown: {
                retail: {
                    applications: finalRetailApps,
                    amountPerApp: retailCost,
                    totalAmount: finalRetailApps * retailCost,
                    probability: cappedRetailProb,
                    isGuaranteed: categoryStatus.retailGuaranteed,
                    allotmentType: 'LOTTERY'
                },
                hniSmall: {
                    applications: finalHniSmallApps,
                    amountPerApp: hniSmallCost,
                    totalAmount: finalHniSmallApps * hniSmallCost,
                    probability: cappedHniSmallProb,
                    isGuaranteed: categoryStatus.hniSmallGuaranteed,
                    allotmentType: 'LOTTERY'
                },
                hniBig: {
                    applications: finalHniBigApps,
                    amountPerApp: hniBigCost,
                    totalAmount: finalHniBigApps * hniBigCost,
                    probability: cappedHniBigProb,
                    isGuaranteed: categoryStatus.hniBigGuaranteed,
                    allotmentType: 'LOTTERY'
                }
            }
        },
        probabilities: {
            retail: cappedRetailProb,
            hniSmall: cappedHniSmallProb,
            hniBig: cappedHniBigProb
        },
        categoryStatus,
        warnings,
        inputs: {
            totalCapital,
            numDemats,
            ipoType: 'mainboard',
            lotValue,
            subscriptions: { retail: retailSubscription, hniSmall: hniSmallSubscription, hniBig: hniBigSubscription }
        }
    };
}

/**
 * ================================================================================
 * BRANCH B: SME IPO (Retail = LOTTERY, HNI = PROPORTIONATE)
 * ================================================================================
 */
function optimizeSME({
    totalCapital,
    numDemats,
    lotValue,
    retailSubscription,
    hniSmallSubscription,
    hniBigSubscription
}) {
    // VALIDATION: Check for invalid or missing subscription data
    if (!retailSubscription || retailSubscription <= 0 ||
        !hniSmallSubscription || hniSmallSubscription <= 0 ||
        !hniBigSubscription || hniBigSubscription <= 0) {
        return {
            success: false,
            error: 'INVALID_SUBSCRIPTION_DATA',
            message: 'This IPO has missing or invalid subscription data. Please select an IPO with complete subscription information.'
        };
    }

    // STEP S1: Calculate retail probability
    const retailProb = 1 / retailSubscription;

    // STEP S2: Calculate SME retail application parameters
    let lotsPerRetailApp = Math.floor(RETAIL_MAX / lotValue);
    if (lotsPerRetailApp === 0 && lotValue <= RETAIL_MAX) {
        lotsPerRetailApp = 1;
    }
    const retailAppCost = lotsPerRetailApp * lotValue;
    const maxRetailPossible = Math.min(numDemats, Math.floor(totalCapital / retailAppCost));

    // STEP S3: Calculate HNI proportionate parameters
    let capitalPerGuaranteedLotShni = lotValue * hniSmallSubscription;
    let capitalPerGuaranteedLotBhni = lotValue * hniBigSubscription;

    // Edge case: if subscription < 1
    if (capitalPerGuaranteedLotShni < lotValue) capitalPerGuaranteedLotShni = lotValue;
    if (capitalPerGuaranteedLotBhni < lotValue) capitalPerGuaranteedLotBhni = lotValue;

    // STEP S4: Evaluate all strategic options
    const options = [];

    // ─── OPTION A: ALL RETAIL ───
    if (maxRetailPossible > 0) {
        const retailAppsA = maxRetailPossible;
        const retailCostA = retailAppsA * retailAppCost;
        const retailGuaranteedA = retailProb >= 1.0 ? retailAppsA : 0;
        const retailExpectedA = retailProb >= 1.0 ? retailAppsA : retailAppsA * retailProb;

        options.push({
            name: 'ALL_RETAIL',
            retailApps: retailAppsA,
            shniApps: 0,
            shniAmount: 0,
            bhniApps: 0,
            bhniAmount: 0,
            guaranteedLots: retailGuaranteedA,
            expectedLots: retailExpectedA,
            totalCost: retailCostA
        });
    }

    // ─── OPTION B: sHNI (max ₹10L) + REMAINING TO RETAIL ───
    if (totalCapital >= HNI_SMALL_MIN) {
        const shniAmountB = Math.min(totalCapital, HNI_SMALL_MAX);
        const shniPropB = shniAmountB / capitalPerGuaranteedLotShni;
        const shniGuaranteedB = Math.floor(shniPropB);
        const shniFractionalB = shniPropB - shniGuaranteedB;

        const remainingCapitalB = totalCapital - shniAmountB;
        const remainingDematsB = numDemats - 1;
        const retailAppsB = Math.min(remainingDematsB, Math.floor(remainingCapitalB / retailAppCost));
        const retailCostB = retailAppsB * retailAppCost;
        const retailGuaranteedB = retailProb >= 1.0 ? retailAppsB : 0;
        const retailExpectedB = retailProb >= 1.0 ? retailAppsB : retailAppsB * retailProb;

        options.push({
            name: 'SHNI_PLUS_RETAIL',
            retailApps: retailAppsB,
            shniApps: 1,
            shniAmount: shniAmountB,
            bhniApps: 0,
            bhniAmount: 0,
            guaranteedLots: shniGuaranteedB + retailGuaranteedB,
            expectedLots: shniGuaranteedB + shniFractionalB + retailExpectedB,
            totalCost: shniAmountB + retailCostB
        });
    }

    // ─── OPTION C1: ALL CAPITAL INTO bHNI ───
    if (totalCapital >= HNI_BIG_MIN) {
        const bhniAmountC1 = totalCapital;
        const bhniPropC1 = bhniAmountC1 / capitalPerGuaranteedLotBhni;
        const bhniGuaranteedC1 = Math.floor(bhniPropC1);
        const bhniFractionalC1 = bhniPropC1 - bhniGuaranteedC1;

        options.push({
            name: 'ALL_BHNI',
            retailApps: 0,
            shniApps: 0,
            shniAmount: 0,
            bhniApps: 1,
            bhniAmount: bhniAmountC1,
            guaranteedLots: bhniGuaranteedC1,
            expectedLots: bhniGuaranteedC1 + bhniFractionalC1,
            totalCost: bhniAmountC1
        });
    }

    // ─── OPTION C2: bHNI (minimum for N guaranteed) + REMAINING TO RETAIL ───
    if (totalCapital >= HNI_BIG_MIN) {
        const maxGuaranteedBhni = Math.floor(totalCapital / capitalPerGuaranteedLotBhni);

        if (maxGuaranteedBhni >= 1) {
            const bhniAmountC2 = maxGuaranteedBhni * capitalPerGuaranteedLotBhni;
            const remainingCapitalC2 = totalCapital - bhniAmountC2;
            const remainingDematsC2 = numDemats - 1;
            const retailAppsC2 = Math.min(remainingDematsC2, Math.floor(remainingCapitalC2 / retailAppCost));

            if (retailAppsC2 > 0) {
                const retailCostC2 = retailAppsC2 * retailAppCost;
                const retailGuaranteedC2 = retailProb >= 1.0 ? retailAppsC2 : 0;
                const retailExpectedC2 = retailProb >= 1.0 ? retailAppsC2 : retailAppsC2 * retailProb;

                options.push({
                    name: 'BHNI_GUARANTEED_PLUS_RETAIL',
                    retailApps: retailAppsC2,
                    shniApps: 0,
                    shniAmount: 0,
                    bhniApps: 1,
                    bhniAmount: bhniAmountC2,
                    guaranteedLots: maxGuaranteedBhni + retailGuaranteedC2,
                    expectedLots: maxGuaranteedBhni + retailExpectedC2,
                    totalCost: bhniAmountC2 + retailCostC2
                });
            }
        }
    }

    // ─── OPTION D: sHNI (max ₹10L) + bHNI (remaining) ───
    if (totalCapital >= (HNI_SMALL_MAX + HNI_BIG_MIN) && numDemats >= 2) {
        const shniAmountD = HNI_SMALL_MAX;
        const bhniAmountD = totalCapital - shniAmountD;

        const shniPropD = shniAmountD / capitalPerGuaranteedLotShni;
        const shniGuaranteedD = Math.floor(shniPropD);
        const shniFractionalD = shniPropD - shniGuaranteedD;

        const bhniPropD = bhniAmountD / capitalPerGuaranteedLotBhni;
        const bhniGuaranteedD = Math.floor(bhniPropD);
        const bhniFractionalD = bhniPropD - bhniGuaranteedD;

        options.push({
            name: 'SHNI_PLUS_BHNI',
            retailApps: 0,
            shniApps: 1,
            shniAmount: shniAmountD,
            bhniApps: 1,
            bhniAmount: bhniAmountD,
            guaranteedLots: shniGuaranteedD + bhniGuaranteedD,
            expectedLots: shniGuaranteedD + shniFractionalD + bhniGuaranteedD + bhniFractionalD,
            totalCost: shniAmountD + bhniAmountD
        });
    }

    // ─── OPTION E: OPTIMAL sHNI + bHNI SPLIT ───
    if (totalCapital >= (HNI_SMALL_MIN + HNI_BIG_MIN) && numDemats >= 2) {
        let bestOptionE = null;
        let bestGuaranteedE = -1;
        let bestExpectedE = -1;

        const stepSize = Math.max(lotValue, 100000);

        for (let shniAmountE = HNI_SMALL_MIN; shniAmountE <= HNI_SMALL_MAX; shniAmountE += stepSize) {
            const remainingForBhniE = totalCapital - shniAmountE;

            if (remainingForBhniE >= HNI_BIG_MIN) {
                const bhniAmountE = remainingForBhniE;

                const shniPropE = shniAmountE / capitalPerGuaranteedLotShni;
                const shniGuaranteedE = Math.floor(shniPropE);
                const shniFractionalE = shniPropE - shniGuaranteedE;

                const bhniPropE = bhniAmountE / capitalPerGuaranteedLotBhni;
                const bhniGuaranteedE = Math.floor(bhniPropE);
                const bhniFractionalE = bhniPropE - bhniGuaranteedE;

                const totalGuaranteedE = shniGuaranteedE + bhniGuaranteedE;
                const totalExpectedE = shniGuaranteedE + shniFractionalE + bhniGuaranteedE + bhniFractionalE;

                if (totalGuaranteedE > bestGuaranteedE ||
                    (totalGuaranteedE === bestGuaranteedE && totalExpectedE > bestExpectedE)) {
                    bestGuaranteedE = totalGuaranteedE;
                    bestExpectedE = totalExpectedE;
                    bestOptionE = {
                        name: 'OPTIMAL_SHNI_BHNI_SPLIT',
                        retailApps: 0,
                        shniApps: 1,
                        shniAmount: shniAmountE,
                        bhniApps: 1,
                        bhniAmount: bhniAmountE,
                        guaranteedLots: totalGuaranteedE,
                        expectedLots: totalExpectedE,
                        totalCost: shniAmountE + bhniAmountE
                    };
                }
            }
        }

        if (bestOptionE && bestOptionE.shniAmount !== HNI_SMALL_MAX) {
            options.push(bestOptionE);
        }
    }

    // ─── OPTION F: OPTIMAL bHNI + sHNI + RETAIL ───
    if (totalCapital >= (HNI_SMALL_MIN + HNI_BIG_MIN) && numDemats >= 3) {
        let bestOptionF = null;
        let bestGuaranteedF = -1;
        let bestExpectedF = -1;

        const stepSize = Math.max(lotValue, 100000);

        for (let shniAmountF = HNI_SMALL_MIN; shniAmountF <= HNI_SMALL_MAX; shniAmountF += stepSize) {
            const remainingAfterShni = totalCapital - shniAmountF;

            if (remainingAfterShni >= HNI_BIG_MIN) {
                for (let bhniAmountF = HNI_BIG_MIN; bhniAmountF <= remainingAfterShni; bhniAmountF += stepSize) {
                    const remainingForRetailF = totalCapital - shniAmountF - bhniAmountF;
                    const remainingDematsF = numDemats - 2;

                    if (remainingForRetailF >= retailAppCost && remainingDematsF > 0) {
                        const retailAppsF = Math.min(remainingDematsF, Math.floor(remainingForRetailF / retailAppCost));

                        if (retailAppsF > 0) {
                            const shniPropF = shniAmountF / capitalPerGuaranteedLotShni;
                            const shniGuaranteedF = Math.floor(shniPropF);
                            const shniFractionalF = shniPropF - shniGuaranteedF;

                            const bhniPropF = bhniAmountF / capitalPerGuaranteedLotBhni;
                            const bhniGuaranteedF = Math.floor(bhniPropF);
                            const bhniFractionalF = bhniPropF - bhniGuaranteedF;

                            const retailGuaranteedF = retailProb >= 1.0 ? retailAppsF : 0;
                            const retailExpectedF = retailProb >= 1.0 ? retailAppsF : retailAppsF * retailProb;

                            const totalGuaranteedF = shniGuaranteedF + bhniGuaranteedF + retailGuaranteedF;
                            const totalExpectedF = shniGuaranteedF + shniFractionalF + bhniGuaranteedF + bhniFractionalF + retailExpectedF;
                            const totalCostF = shniAmountF + bhniAmountF + (retailAppsF * retailAppCost);

                            if (totalGuaranteedF > bestGuaranteedF ||
                                (totalGuaranteedF === bestGuaranteedF && totalExpectedF > bestExpectedF)) {
                                bestGuaranteedF = totalGuaranteedF;
                                bestExpectedF = totalExpectedF;
                                bestOptionF = {
                                    name: 'OPTIMAL_SHNI_BHNI_RETAIL',
                                    retailApps: retailAppsF,
                                    shniApps: 1,
                                    shniAmount: shniAmountF,
                                    bhniApps: 1,
                                    bhniAmount: bhniAmountF,
                                    guaranteedLots: totalGuaranteedF,
                                    expectedLots: totalExpectedF,
                                    totalCost: totalCostF
                                };
                            }
                        }
                    }
                }
            }
        }

        if (bestOptionF) {
            options.push(bestOptionF);
        }
    }

    // STEP S5: Select best option
    options.sort((a, b) => {
        if (b.guaranteedLots !== a.guaranteedLots) return b.guaranteedLots - a.guaranteedLots;
        if (b.expectedLots !== a.expectedLots) return b.expectedLots - a.expectedLots;
        return b.totalCost - a.totalCost;
    });

    const bestOption = options[0] || {
        name: 'NO_VALID_OPTION',
        retailApps: 0,
        shniApps: 0,
        shniAmount: 0,
        bhniApps: 0,
        bhniAmount: 0,
        guaranteedLots: 0,
        expectedLots: 0,
        totalCost: 0
    };

    // STEP S6: Extract final values
    const dematsUsed = bestOption.retailApps + bestOption.shniApps + bestOption.bhniApps;

    // Generate warnings
    const warnings = generateWarnings({
        unusedCapital: totalCapital - bestOption.totalCost,
        totalCapital,
        dematsUnused: numDemats - dematsUsed,
        ipoType: 'sme',
        guaranteedAllotments: bestOption.guaranteedLots,
        expectedAllotments: bestOption.expectedLots
    });

    return {
        success: true,
        ipoType: 'sme',
        strategyName: bestOption.name,
        recommendation: {
            retailApplications: bestOption.retailApps,
            hniSmallApplications: bestOption.shniApps,
            hniBigApplications: bestOption.bhniApps,
            hniSmallAmount: bestOption.shniAmount,
            hniBigAmount: bestOption.bhniAmount,
            totalCapitalDeployed: bestOption.totalCost,
            unusedCapital: totalCapital - bestOption.totalCost,
            capitalUtilizationPercent: (bestOption.totalCost / totalCapital) * 100,
            dematsUsed,
            dematsUnused: numDemats - dematsUsed,
            guaranteedAllotments: bestOption.guaranteedLots,
            expectedAllotments: bestOption.expectedLots,
            breakdown: {
                retail: {
                    applications: bestOption.retailApps,
                    amountPerApp: retailAppCost,
                    totalAmount: bestOption.retailApps * retailAppCost,
                    probability: Math.min(retailProb, 1.0),
                    isGuaranteed: retailProb >= 1.0,
                    allotmentType: 'LOTTERY'
                },
                hniSmall: {
                    applications: bestOption.shniApps,
                    amountPerApp: bestOption.shniAmount,
                    totalAmount: bestOption.shniAmount,
                    probability: 'PROPORTIONATE',
                    isGuaranteed: false,
                    allotmentType: 'PROPORTIONATE',
                    guaranteedLots: Math.floor(bestOption.shniAmount / capitalPerGuaranteedLotShni),
                    fractionalLots: (bestOption.shniAmount / capitalPerGuaranteedLotShni) % 1
                },
                hniBig: {
                    applications: bestOption.bhniApps,
                    amountPerApp: bestOption.bhniAmount,
                    totalAmount: bestOption.bhniAmount,
                    probability: 'PROPORTIONATE',
                    isGuaranteed: false,
                    allotmentType: 'PROPORTIONATE',
                    guaranteedLots: Math.floor(bestOption.bhniAmount / capitalPerGuaranteedLotBhni),
                    fractionalLots: (bestOption.bhniAmount / capitalPerGuaranteedLotBhni) % 1
                }
            }
        },
        probabilities: {
            retail: Math.min(retailProb, 1.0),
            hniSmall: 'PROPORTIONATE',
            hniBig: 'PROPORTIONATE'
        },
        allOptions: options.slice(0, 5),
        warnings,
        inputs: {
            totalCapital,
            numDemats,
            ipoType: 'sme',
            lotValue,
            subscriptions: { retail: retailSubscription, hniSmall: hniSmallSubscription, hniBig: hniBigSubscription }
        },
        smeParameters: {
            lotsPerRetailApp,
            retailAppCost,
            capitalPerGuaranteedLotShni,
            capitalPerGuaranteedLotBhni
        }
    };
}

/**
 * Generate warnings based on allocation results
 */
function generateWarnings({ unusedCapital, totalCapital, dematsUnused, ipoType, guaranteedAllotments, expectedAllotments }) {
    const warnings = [];

    if (unusedCapital > totalCapital * 0.2) {
        warnings.push('More than 20% capital unused. Consider if additional demats are available.');
    }

    if (dematsUnused > 0 && ipoType === 'mainboard') {
        warnings.push('Unused demats in Mainboard IPO. Each demat is a lottery ticket!');
    }

    if (guaranteedAllotments === 0 && expectedAllotments < 0.5) {
        warnings.push('Low expected allotments. Consider if this IPO is worth applying.');
    }

    return warnings;
}

/**
 * Format currency for display
 */
export function formatCurrency(amount) {
    if (amount >= 10000000) {
        return `₹${(amount / 10000000).toFixed(2)} Cr`;
    } else if (amount >= 100000) {
        return `₹${(amount / 100000).toFixed(2)} L`;
    } else if (amount >= 1000) {
        return `₹${(amount / 1000).toFixed(1)}K`;
    }
    return `₹${amount.toLocaleString('en-IN')}`;
}

/**
 * Format percentage for display
 */
export function formatPercentage(value) {
    if (value === 'PROPORTIONATE') {
        return 'Proportionate';
    }
    if (value >= 1) {
        return '100% ✓';
    }
    return `${(value * 100).toFixed(2)}%`;
}

/**
 * Format subscription times
 */
export function formatSubscription(times) {
    if (times >= 1) {
        return `${times.toFixed(2)}x`;
    }
    return `${(times * 100).toFixed(0)}%`;
}
