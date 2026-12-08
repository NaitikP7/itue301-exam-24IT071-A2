// Task 3: 404 handler for unknown routes (returns structured JSON with no stack trace)
const notFoundHandler = (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.originalUrl}`,
  });
};

module.exports = notFoundHandler;
