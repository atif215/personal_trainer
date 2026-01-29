/**
 * Currency formatting utilities for GBP (British Pounds)
 * All prices in the application are in GBP (£)
 */

/**
 * Format a number as GBP currency
 * @param {number} amount - The amount to format
 * @param {boolean} includeSymbol - Whether to include £ symbol (default: true)
 * @returns {string} Formatted currency string
 */
export const formatGBP = (amount, includeSymbol = true) => {
  if (typeof amount !== 'number' || isNaN(amount)) {
    return includeSymbol ? '£0.00' : '0.00';
  }
  
  const formatted = amount.toFixed(2);
  return includeSymbol ? `£${formatted}` : formatted;
};

/**
 * Format a number as GBP without decimal places (for whole pounds)
 * @param {number} amount - The amount to format
 * @returns {string} Formatted currency string (e.g., "£99")
 */
export const formatGBPWhole = (amount) => {
  if (typeof amount !== 'number' || isNaN(amount)) {
    return '£0';
  }
  
  return `£${Math.round(amount)}`;
};

/**
 * Parse a string price to a number
 * Handles formats like "£99.99", "99.99", or "99"
 * @param {string|number} price - The price to parse
 * @returns {number} Parsed price
 */
export const parsePrice = (price) => {
  if (typeof price === 'number') {
    return price;
  }
  
  if (typeof price === 'string') {
    // Remove £ symbol and any whitespace, then parse
    const cleaned = price.replace(/£|\s/g, '').trim();
    const parsed = parseFloat(cleaned);
    return isNaN(parsed) ? 0 : parsed;
  }
  
  return 0;
};

/**
 * Display price range (e.g., "£29.99 - £99.99")
 * @param {number} minPrice - Minimum price
 * @param {number} maxPrice - Maximum price
 * @returns {string} Formatted price range
 */
export const formatPriceRange = (minPrice, maxPrice) => {
  return `${formatGBP(minPrice)} - ${formatGBP(maxPrice)}`;
};

export default {
  formatGBP,
  formatGBPWhole,
  parsePrice,
  formatPriceRange
};
