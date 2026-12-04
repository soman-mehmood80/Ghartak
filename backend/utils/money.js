'use strict';

const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

function formatPKR(amount) {
  const value = Math.max(0, Math.round(Number(amount) || 0));
  return `Rs ${value.toLocaleString('en-PK')}`;
}

module.exports = { round2, formatPKR };
