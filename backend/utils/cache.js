const NodeCache = require('node-cache');

// Shared in-memory cache instance with 60-second TTL
module.exports = new NodeCache({ stdTTL: 60 });
