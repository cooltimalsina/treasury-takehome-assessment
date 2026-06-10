# Sample label notes

Use clear, high-contrast label photos for best Textract accuracy. The prototype does not integrate with COLA.

## Passing distilled spirits example

Include on the label image:

- Brand: `Old Tom Distillery` (any case)
- Class: `Kentucky Straight Bourbon Whiskey`
- ABV: `45% Alc./Vol.` or `90 Proof`
- Net contents: `750 mL`
- Bottler address matching application
- Country: `United States`
- Full federal warning starting with exactly `GOVERNMENT WARNING:`

## Government warning (strict)

Required prefix (exact uppercase): `GOVERNMENT WARNING:`

Required body text must match federal wording used in `backend/shared/validation.py`.
