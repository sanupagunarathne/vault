# Spending intelligence

Descriptive figures use recorded gross purchases. Cash flow and reporting use net expenses. Comparisons match day counts up to the shorter month. All projections assume complete tracking after the opening position. Unrecorded days count as zero and may bias estimates downward.

The simple runway uses current spendable funds divided by trailing 28-day gross daily spending. Require at least 28 days of purchase history and seven active days. Scenario runways require 30 days since opening and seven discretionary purchase days. Project discretionary spending at 80%, 100% or 120% of the daily rate and subtract scheduled bills, including overdue amounts, for up to 365 days. Linked payment postings are excluded from the discretionary sample. Future income is omitted. Manually logged bills without links can still be counted twice.

For a seven-day estimate, compare trailing 7 and 28 day means over 28 historical one-day predictions. Choose the smaller mean absolute error, preferring the longer window on ties. Require 56 days of history and at least seven spending days per half. No claim of statistical confidence is made.

Flag category purchases exceeding twice the preceding median and the median plus four median absolute deviations over 10 to 30 earlier samples. A possible repeat requires the last three purchases at a normalized merchant to have equal amounts, with first interval at least six days and interval difference at most three days. These rules produce review candidates, never automatic postings. Recompute from active entries after changes.
