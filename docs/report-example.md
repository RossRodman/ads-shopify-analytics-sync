# Ad Performance Report: Last 28 Days

## Overview

Over the last 28 days you spent **$46,816.23** on Meta and Google Ads. Platforms reported **$116,973.61** in ad revenue from **1,655 conversions**, which gives a blended **ROAS of 2.50** and a **CPA of $28.29**. Total store revenue was **$148,342.40** from **1,987 orders**, so your **MER is 3.17**. Overall the account is profitable at the blended level. However, five anomalies appeared in early to mid December, and the most recent ones are on Meta, where conversion rates fell sharply while click-through rates held steady. That pattern usually points to a problem after the click (site, offer, or tracking) rather than with the ads themselves.

---

## 1. Meta "Retargeting - 7d": ROAS halved (Dec 11–15)

**What happened:** ROAS fell from a usual **3.672** to **1.865** over five days. Spend (**$160.52** vs. usual **$161.65**) and CTR (**0.021**, unchanged) were normal, but conversion rate dropped from **0.045** to **0.021**.

**Likely cause:** People are clicking as usual but buying half as often. This is the most recent anomaly and may still be ongoing. It overlaps with the Prospecting drop on Dec 13 (below), so a shared cause is likely:

- a site or checkout problem;
- a change to pricing, stock, shipping, or discounts;
- a Meta Pixel / Conversions API tracking gap.

**What to check:**

- Compare Shopify orders from Meta traffic for Dec 11–15 against Meta-reported conversions. If Shopify orders held up, it's a tracking issue. If they fell, it's a site or offer issue.
- Test checkout on mobile and desktop. Check whether the products featured in retargeting ads are in stock and correctly priced.
- Check Events Manager for pixel/CAPI errors or drops in event match quality.

## 2. Meta "Prospecting - Broad": spend spike with collapsed conversions (Dec 13)

**What happened:** Spend jumped to **$1,305.33** against a usual **$426.21**, roughly 3x normal. CTR was steady at **0.012**, but conversion rate fell from **0.022** to **0.007**, and ROAS dropped from **1.623** to **0.474**.

**Likely cause:** A budget increase, a campaign budget optimization shift, or a rule change let the campaign spend about 3x normal in one day. At the same time, the conversion problem seen in Retargeting appears to have hit this campaign too. The extra spend bought clicks that didn't convert.

**What to check or change:**

- Review the change history for Dec 13: budget edits, automated rules, bid strategy changes, or a new ad set.
- Add a spend cap or automated rule to stop single-day spikes above a set multiple of normal budget.
- Fix the conversion issue from Section 1 before scaling budget again.

## 3. Google "Performance Max": zero conversions for two days (Dec 9–10)

**What happened:** Spend (**$355.71** vs. usual **$364.02**) and CTR (**0.011**, unchanged) were normal, but conversion rate and ROAS both went to **0**. Normal levels are **0.035** CVR and **2.983** ROAS.

**Likely cause:** Normal traffic with zero conversions almost always means a **tracking break**, such as a Google tag or Shopify Google & YouTube app issue, a conversion action change, or consent mode settings. It is less likely to be a real sales drop. Missing conversion data can also mislead PMax's bidding for days afterward.

**What to check:**

- Compare Shopify orders on Dec 9–10 against Google-reported conversions.
- In Google Ads, check conversion action status and diagnostics. Confirm the purchase tag is firing on the order confirmation page.
- If the conversions were real but unrecorded, consider uploading them as offline conversions so bidding isn't skewed.

## 4. Google "Generic Search": CTR dropped by about two-thirds (Dec 6)

**What happened:** CTR fell from **0.044** to **0.014**, and ROAS dropped from **2.167** to **0.679**. Spend was slightly above normal (**$288.32** vs. **$268.41**). Conversion rate was fine (**0.031** vs. usual **0.028**).

**Likely cause:** People who clicked still bought, so the issue is _which searches_ the ads showed on, or how the ads looked. Possible causes:

- match-type drift into broader, less relevant queries;
- a disapproved or limited ad;
- lost ad extensions;
- a competitor taking top positions.

**What to check:**

- Review the search terms report for Dec 6 and add negative keywords for irrelevant queries.
- Check ad and asset status, plus auction insights for that day.

## 5. Google "Brand Search": no spend (Dec 2)

**What happened:** Spend was **$0** against a usual **$93.87**. That means no impressions or clicks from your highest-performing campaign, which usually runs a **5.094** ROAS.

**Likely cause:** The campaign was paused or ran out of budget. Other possibilities are a billing or payment issue, ad disapprovals, or a scheduling change. It was a single day and is the oldest anomaly, but brand traffic is cheap and high-intent, so any downtime costs sales and can hand clicks to competitors bidding on your name.

**What to check:**

- Review the change history and billing for Dec 2.
- Set up an alert for when Brand Search spend drops to zero.

---

## Top 3 Next Steps

1. **Diagnose the Meta conversion drop now.** Compare Shopify orders against Meta-reported conversions for Dec 11–15, test checkout, and check Pixel/CAPI health. The issue may still be ongoing and is affecting both retargeting and prospecting.
2. **Audit tracking on both platforms.** The zero-conversion days in Performance Max and the Meta CVR drops both suggest possible tracking failures. Also confirm that the gap between platform conversions (1,655) and Shopify orders (1,987) is in line with what you normally see.
3. **Add spend guardrails and alerts.** Set budget caps or rules to catch spikes like the 3x Prospecting day, and set zero-spend alerts for Brand Search.

## Anomalies

- 2026-12-11..2026-12-15 meta "Retargeting - 7d": roas_decline - spend 160.524 (usual 161.645), ctr 0.021 (usual 0.021), cvr 0.021 (usual 0.045), roas 1.865 (usual 3.672)
- 2026-12-13 meta "Prospecting - Broad": spend_spike - spend 1305.33 (usual 426.21), ctr 0.012 (usual 0.012), cvr 0.007 (usual 0.022), roas 0.474 (usual 1.623)
- 2026-12-09..2026-12-10 google "Performance Max": conversion_drop - spend 355.71 (usual 364.015), ctr 0.011 (usual 0.011), cvr 0 (usual 0.035), roas 0 (usual 2.983)
- 2026-12-06 google "Generic Search": ctr_drop - spend 288.32 (usual 268.41), ctr 0.014 (usual 0.044), cvr 0.031 (usual 0.028), roas 0.679 (usual 2.167)
- 2026-12-02 google "Brand Search": zero_spend - spend 0 (usual 93.87), ctr 0 (usual 0.102), cvr 0 (usual 0.08), roas 0 (usual 5.094)
