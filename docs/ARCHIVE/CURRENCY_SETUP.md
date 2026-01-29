# Currency Configuration - GBP (British Pounds)

This document outlines the currency setup for the Personal Trainer Platform.

## Currency Standard

**All prices and monetary values in this application are denominated in GBP (British Pounds - £)**

## Implementation Details

### Database
- All price columns use `DECIMAL(10, 2)` to store GBP values
- Column names include: `price`, `amount`, `hourly_rate`, `reward_points`, `total_points`
- Example: A value of `99.99` represents £99.99

### Backend
- No currency conversion is performed; values are stored and returned as-is in GBP
- API endpoints accept and return prices in GBP format
- All payment processing assumes GBP currency

### Frontend

#### Currency Formatter Utility

A utility file is provided at `frontend/web/src/utils/currencyFormatter.js` with the following functions:

```javascript
// Format with GBP symbol and 2 decimal places (default)
formatGBP(99.99)  // Returns: "£99.99"
formatGBP(99)     // Returns: "£99.00"

// Format without symbol
formatGBP(99.99, false)  // Returns: "99.99"

// Format whole pounds only (no decimals)
formatGBPWhole(99.99)  // Returns: "£99"

// Parse price strings
parsePrice('£99.99')  // Returns: 99.99
parsePrice('99.99')   // Returns: 99.99

// Format price ranges
formatPriceRange(29.99, 99.99)  // Returns: "£29.99 - £99.99"
```

#### Usage in Components

```jsx
import { formatGBP, formatGBPWhole } from '../utils/currencyFormatter';

// Display price
<div>{formatGBP(package.price)}</div>

// Display points (whole numbers)
<div>{formatGBPWhole(points)}</div>
```

### Components Using Currency

1. **PackageSelection.jsx** - Displays package prices in GBP
2. **PaymentConfirmation.jsx** - Shows order total and subscription prices in GBP
3. **MySubscriptions.jsx** - Displays subscription prices and billing amounts in GBP
4. **GamificationDashboard.jsx** - Shows point values (numeric, not currency)
5. **HabitTracking.jsx** - No currency display

## Payment Processing

- Stripe integration (when implemented) should be configured for GBP
- All Stripe amounts must be in pence (multiply by 100)
- Example: £99.99 = 9999 pence in Stripe API calls

## Testing

### Test Data
All test files use GBP currency:
- `packages.test.js` - Test packages with GBP prices
- `payment.test.js` - Test payments in GBP
- `content.test.js` - Test content with GBP prices

### Example Test Data
```javascript
const testPackage = {
  name: 'Premium Plan',
  price: 49.99,  // £49.99 GBP
  duration: 30
};
```

## Conversion Notes

If future requirements need to support multiple currencies:
1. Add a `currency` field to relevant database tables
2. Create conversion service with current exchange rates
3. Update API responses to include currency field
4. Update frontend formatter to handle dynamic currency selection
5. Store exchange rate history for audit trails

## Exchange Rate Display

If displaying equivalent values in other currencies, always:
1. Clearly indicate GBP as primary currency
2. Show conversion date and rate used
3. Add disclaimer that converted amounts are approximate
4. Only show conversions in read-only contexts

## Locale and Formatting

- GBP symbol: £
- Decimal separator: . (period)
- Thousands separator: , (comma) for amounts over £999.99
- Example: £1,234.56

## Future Enhancements

- Add `localeString()` method for automatic thousands separators
- Create component wrapper for consistent currency display
- Add currency toggle in user preferences (read-only display)
- Implement currency history tracking for financial reports
