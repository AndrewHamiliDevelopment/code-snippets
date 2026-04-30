const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

const envPath = path.resolve(__dirname, '..', '.env.localstack');

if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath });
}

module.exports = process.env;