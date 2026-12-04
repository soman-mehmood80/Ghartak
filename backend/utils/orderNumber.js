'use strict';

function makeOrderNumber(date = new Date()) {
  const y = String(date.getFullYear()).slice(-2);
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const rand = String(Math.floor(10000 + Math.random() * 90000));
  return `GT-${y}${m}${d}-${rand}`;
}

module.exports = { makeOrderNumber };
