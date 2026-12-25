const ApiError = require("../utils/ApiError");

const toFieldErrors = (issues) =>
  issues.flatMap((issue) =>
    issue.code === "unrecognized_keys"
      ? issue.keys.map((key) => ({ field: key, message: `Unknown field: ${key}` }))
      : [{ field: issue.path.join("."), message: issue.message }]
  );

// Replaces req.body / req.params with the parsed values,
// so controllers only ever see clean data.
const validate = ({ body, params }) => (req, res, next) => {
  if (params) {
    const result = params.safeParse(req.params);
    if (!result.success) {
      throw new ApiError(400, "Validation failed", toFieldErrors(result.error.issues));
    }
    req.params = result.data;
  }

  if (body) {
    const result = body.safeParse(req.body ?? {});
    if (!result.success) {
      throw new ApiError(400, "Validation failed", toFieldErrors(result.error.issues));
    }
    req.body = result.data;
  }

  next();
};

module.exports = validate;
