'use strict';

const mongoose = require('mongoose');

module.exports = new mongoose.Schema(
  {
    lat: { type: Number, required: true, min: -90, max: 90 },
    lng: { type: Number, required: true, min: -180, max: 180 },
    accuracy: { type: Number, min: 0, default: null },
    capturedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);
