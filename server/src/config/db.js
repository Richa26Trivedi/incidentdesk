const mongoose = require('mongoose');

async function connectDb(uri) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
}

module.exports = { connectDb };
