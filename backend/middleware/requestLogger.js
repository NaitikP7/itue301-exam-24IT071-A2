// Global request logger capturing final status code and elapsed time in ms
const requestLogger = (req, res, next) => {
  const start = Date.now();

  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(
      `[${req.method}] [${req.originalUrl}] [${res.statusCode}] [${duration} ms]`
    );
  });

  next();
};

module.exports = requestLogger;
