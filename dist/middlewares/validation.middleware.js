"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateSchema = void 0;
const validateSchema = (schema, source) => {
    return (req, res, next) => {
        try {
            const sourceUpper = source.toUpperCase();
            let dataToValidate;
            if (sourceUpper === 'BODY') {
                dataToValidate = req.body;
            }
            else if (sourceUpper === 'QUERY') {
                dataToValidate = req.query;
            }
            else if (sourceUpper === 'PARAMS') {
                dataToValidate = req.params;
            }
            else {
                dataToValidate = req.body;
            }
            const validatedData = schema.parse(dataToValidate);
            // Replace the request data with the validated/transformed data
            if (sourceUpper === 'BODY') {
                req.body = validatedData;
            }
            else if (sourceUpper === 'QUERY') {
                req.query = validatedData;
            }
            else if (sourceUpper === 'PARAMS') {
                req.params = validatedData;
            }
            next();
        }
        catch (err) {
            next(err);
        }
    };
};
exports.validateSchema = validateSchema;
//# sourceMappingURL=validation.middleware.js.map