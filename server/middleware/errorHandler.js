const notFound = (req, res, next) => {
  const err = new Error("Route Not Found");
  err.status = 404;
  next(err);
};

const errorHandler = (error) => {
  if (typeof error === "string") {
    console.error(error);
    return;
  }
  if (error instanceof Error) {
    console.error(error.message);
    return;
  }
  console.error("Unknown error:", error);
};

module.exports = { notFound, errorHandler };