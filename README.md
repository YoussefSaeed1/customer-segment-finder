# Customer segment finder

A web app on top of the project [Retail Customer Segmentation Using RFM Features](https://github.com/YoussefSaeed1/retail-customer-segmentation-rfm).

| Screen | What it does |
|---|---|
| Customer | Places one customer in a segment and shows where they stand on the customer map |
| Upload | Cleans an invoice CSV, builds the six features and segments every customer, all inside the browser. Other column names can be matched on screen, and the app warns when a shop is unlike the one the model learned from |
| Segments | Compares the four segments side by side |
| Ask | Answers questions in Arabic or English. Gemini writes the sentence; the project's code supplies the numbers |

## Does it match the project?

On the full Online Retail II file (1,067,371 lines) the app keeps 794,183 lines and places 5,832 customers. All six features and the segment of every customer equal the notebooks' output.

## Run it

```
npm test            # 11 checks, no packages needed
npx vercel dev      # the app with the chat
```

The chat needs `GEMINI_API_KEY` in the Vercel project's environment variables. Without it, the other screens work and the suggested questions show saved answers.

## Limits

- The model learned from one gift-ware shop. Train it again before using it on another shop.
- The daily and per-minute question limits are kept per server copy, so they are a brake and not a guarantee.
- The wording of chat answers can be wrong. Numbers that are not in the project's results are flagged.

Data: Online Retail II, UCI Machine Learning Repository, CC BY 4.0. `sample_invoices.csv` is a small extract of it.
