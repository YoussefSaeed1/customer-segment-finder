// Every number the chat may use. All come from the notebooks and the final report.
import { SEGMENTS, FEATURES, distances, problem } from './engine.js';
export const FACTS = {
  Lapsed: { share_of_customers_pct: 29.1, share_of_net_spend_pct: 5.5, median_days_since_last_purchase: 443, median_orders: 1, median_net_spend_gbp: 333.7, median_returned_pct: 0, median_days_since_first_purchase: 573, median_different_products: 22, description: 'Bought little, a long time ago.', suggested_action: 'Low-cost win-back campaigns through cheap channels. Test in a campaign first.' },
  'High-return': { share_of_customers_pct: 2.5, share_of_net_spend_pct: 0.9, median_days_since_last_purchase: 275, median_orders: 3, median_net_spend_gbp: 442.41, median_returned_pct: 26, median_days_since_first_purchase: 555, median_different_products: 22, description: 'Send back a large part of what they buy.', suggested_action: 'Review the products and reasons for returns before including them in promotions.' },
  New: { share_of_customers_pct: 29.8, share_of_net_spend_pct: 7.8, median_days_since_last_purchase: 58, median_orders: 2, median_net_spend_gbp: 508.8, median_returned_pct: 0, median_days_since_first_purchase: 187, median_different_products: 29, description: 'Joined more recently and have bought only a few times. New means recently joined, not first purchase.', suggested_action: 'A second-purchase offer for customers with one order, and product recommendations for those who already ordered again (62.7% of the segment). Test in a campaign first.' },
  'Loyal high-value': { share_of_customers_pct: 38.5, share_of_net_spend_pct: 85.9, median_days_since_last_purchase: 37, median_orders: 8, median_net_spend_gbp: 2809.02, median_returned_pct: 1, median_days_since_first_purchase: 653, median_different_products: 122, description: 'Buy often, recently and across many products.', suggested_action: 'Loyalty rewards, early access to new ranges and account management.' },
};
const F = {
  get_segments: ({ segment } = {}) => ({ basis: '4,672 training customers', segments: FACTS[segment] ? { [segment]: FACTS[segment] } : FACTS }),
  get_later_purchases: () => ({ basis: '986 test customers, split on the data before 10 June 2011, purchases in the six months after 10 June 2011', bought_again_pct: { 'Loyal high-value': 75.2, New: 42.5, 'High-return': 37.5, Lapsed: 29.3 }, share_of_later_net_spend_pct: { 'Loyal high-value': 84.0, New: 12.2, 'High-return': 0.3, Lapsed: 3.5 }, link_with_buying_again_cramers_v: { 'K-Means segments': 0.382, 'full GMM': 0.355, 'simple RFM score': 0.494 }, note: 'Only 16 High-return test customers, so that share is a rough estimate. The simple RFM score is linked more strongly to buying again than the segments. The segments describe what kind of customer each one is.' }),
  get_model_comparison: () => ({ basis: '1,160 test customers; stability over 20 bootstrap refits', silhouette_higher_is_better: { 'K-Means': 0.341, 'full GMM': 0.064, 'spherical GMM': 0.329 }, davies_bouldin_lower_is_better: { 'K-Means': 1.012, 'full GMM': 1.931 }, stability_mean_ari: { 'K-Means': 0.976, 'full GMM': 0.714 }, note: 'A GMM with round (spherical) clusters comes close, so K-Means is kept as the simpler model. A silhouette of 0.341 means the groups overlap.' }),
  get_project_facts: () => ({ dataset: 'Online Retail II (UCI), one UK online gift-ware retailer, 1 December 2009 to 9 December 2011', raw_lines: 1067371, lines_after_cleaning: 794183, customers_segmented: 5832, training_customers: 4672, test_customers: 1160, features: FEATURES, candidate_features: 10, selected_features: 6, model: 'K-Means with 4 segments, on log-transformed and scaled features', limits: ['Groups overlap', 'One retailer only', 'The actions were not tested in a campaign', 'No sales forecast'] }),
  classify_customer: a => {
    const x = ['days_since_last_purchase', 'orders', 'net_spend_gbp', 'returned_pct', 'days_since_first_purchase', 'different_products'].map(k => typeof a?.[k] === 'number' ? a[k] : NaN); x[3] /= 100;
    const e = problem(x); if (e) return { error: e + ' Ask the user for any missing number; never guess it.' };
    const d = distances(x), o = [0, 1, 2, 3].sort((p, q) => d[p] - d[q]);
    return { segment: SEGMENTS[o[0]], close_call_with: d[o[1]] / d[o[0]] < 1.2 ? SEGMENTS[o[1]] : null, distances: Object.fromEntries(o.map(i => [SEGMENTS[i], +d[i].toFixed(2)])), inputs_used: a };
  },
};
export const call = (name, args) => Object.hasOwn(F, name) ? F[name](args || {}) : { error: 'Unknown function' };
const num = d => ({ type: 'NUMBER', description: d });
export const DECLARATIONS = [
  { name: 'get_segments', description: 'Size, spend, typical values and suggested action of one segment, or of all four when segment is left out.', parameters: { type: 'OBJECT', properties: { segment: { type: 'STRING', enum: SEGMENTS } } } },
  { name: 'get_later_purchases', description: 'How many customers of each segment bought again in the next six months, and how this compares with a simple RFM score.' },
  { name: 'get_model_comparison', description: 'Quality and stability of K-Means against a Gaussian Mixture Model.' },
  { name: 'get_project_facts', description: 'Dataset, cleaning, features, model and limits of the project.' },
  { name: 'classify_customer', description: 'Place one customer in a segment. Call it only when the user has given all six numbers.', parameters: { type: 'OBJECT', properties: { days_since_last_purchase: num('Days since the last purchase'), orders: num('Number of orders'), net_spend_gbp: num('Net spend in pounds, after returns'), returned_pct: num('Returned value as a percentage of purchases, 0 to 100'), days_since_first_purchase: num('Days since the first purchase'), different_products: num('Number of different products bought') }, required: ['days_since_last_purchase', 'orders', 'net_spend_gbp', 'returned_pct', 'days_since_first_purchase', 'different_products'] } },
];

// Numbers written in an answer that are not in the results the code returned (nor in the question)
const plain = s => String(s).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٫/g, '.').replace(/٬/g, ',').replace(/(\d),(?=\d{3}(?!\d))/g, '$1');
const nums = s => (plain(s).match(/\d+(?:\.\d+)?/g) || []);
export function unknownNumbers(answer, results, question) {
  const known = [...nums(JSON.stringify(results)), ...nums(question)].map(Number);
  return [...new Set(nums(answer))].filter(t => { const v = +t, p = (t.split('.')[1] || '').length; return !(v <= 6 && p === 0) && !known.some(k => Math.abs(k - v) <= 0.5 * 10 ** -p + 1e-9); });
}
// A number written in words cannot be checked, so the answer is asked for again in digits
const WORDS = /(?:عشرين|تلاتين|ثلاثين|أربعين|اربعين|خمسين|ستين|سبعين|تمانين|ثمانين|تسعين)|(?:^|[^\d%٪.\s])\s+(?:في المية|في المئة|بالمية|بالمئة)|\b(?:twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)\b/i;
export const spelledNumber = s => WORDS.test(s);
