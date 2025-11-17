# Fee Rules Configuration Guide

## Overview

The fee rules system supports three application strategies:

1.  **ALWAYS** -- Applies to every transaction\
2.  **TRANSACTION_NUMBER** -- Applies based on transaction count\
3.  **AMOUNT_RANGE** -- Applies based on transaction amount

------------------------------------------------------------------------

## Database Schema

``` sql
CREATE TABLE fee_rules (
  id UUID PRIMARY KEY,
  type VARCHAR(50) NOT NULL,          -- FIXED, PERCENTAGE, FX_SPREAD
  value DECIMAL(10,4) NOT NULL,
  application_type VARCHAR(50) NOT NULL DEFAULT 'ALWAYS',

  -- Transaction number range
  applies_from_tx INTEGER NULL,
  applies_to_tx INTEGER NULL,

  -- Amount range
  applies_from_amount DECIMAL(10,2) NULL,
  applies_to_amount DECIMAL(10,2) NULL,

  priority INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  description TEXT NULL,

  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

------------------------------------------------------------------------

## Examples

### 1. Tiered Amount-Based Fees

``` sql
-- Tier 1: 0–1000 → 1%
INSERT INTO fee_rules (...)
VALUES ('PERCENTAGE', 1.0, 'AMOUNT_RANGE', 0, 1000, 1, '1% for $0–$1,000');

-- Tier 2: 1000–10000 → 1.5%
INSERT INTO fee_rules (...)
VALUES ('PERCENTAGE', 1.5, 'AMOUNT_RANGE', 1000.01, 10000, 2, '1.5% for $1,000–$10,000');

-- Tier 3: >10000 → 2%
INSERT INTO fee_rules (...)
VALUES ('PERCENTAGE', 2.0, 'AMOUNT_RANGE', 10000.01, NULL, 3, '2% above $10,000');
```

------------------------------------------------------------------------

### 2. New User Discount (by Transaction Number)

``` sql
INSERT INTO fee_rules (...)
VALUES (
  'PERCENTAGE',
  0.5,
  'TRANSACTION_NUMBER',
  1,
  10,
  1,
  '0.5% for first 10 transactions'
);
```

------------------------------------------------------------------------

### 3. Fixed Fee (Always Applied)

``` sql
INSERT INTO fee_rules (...)
VALUES ('FIXED', 5.0, 'ALWAYS', 100, 'Fixed $5 processing fee');
```

------------------------------------------------------------------------

### 4. FX Spread

``` sql
INSERT INTO fee_rules (...)
VALUES ('FX_SPREAD', 1.5, 'ALWAYS', 10, '1.5% FX spread');
```

------------------------------------------------------------------------

### 5. Combined Example (Real Merchant Scenario)

Includes:

-   Fixed processing fee\
-   Tiered percentage fees\
-   Discount for first 100 transactions\
-   FX spread

(Full SQL available in original example.)

------------------------------------------------------------------------

## Example Calculations

    Tx #5: $500 USD→MXN
    - Fixed fee: $5
    - FX spread: $7.50
    - Promo: $2.50
    Total: $15.00

    Tx #150: $5,000 USD→MXN
    - Fixed fee: $5
    - FX spread: $75
    - Tier 2: $75
    Total: $155.00

------------------------------------------------------------------------

## Migration Notes

-   Adds new columns\
-   Sets `application_type = TRANSACTION_NUMBER` if TX range values
    exist\
-   Defaults to `ALWAYS` otherwise\
-   `priority = 0` added by default

------------------------------------------------------------------------

## Testing with Swagger

``` json
POST /fee-calculator/calculate
{
  "amount": 1000,
  "transaction_number": 5,
  "currency_from": "USD",
  "currency_to": "MXN"
}
```

Response contains total fee, breakdown, and applied rules.

------------------------------------------------------------------------

## Important Notes

1.  **Priority**: Lower value = higher precedence\
2.  **Null values** represent unbounded ranges\
3.  **Multiple rules can apply simultaneously**\
4.  Indexes on `application_type`, `priority`, and `is_active` improve
    performance
