import Joi from "joi";

const userValidationSchema = Joi.object({
  email: Joi.string().email().required().messages({
    "string.email": "Please provide a valid email address",
    "any.required": "Email is required",
  }),
  password: Joi.string().min(8).required().messages({
    "string.min": "Password must be at least 8 characters long",
  }),
  role: Joi.string().valid("admin", "therapist", "customer").required(),
  firstName: Joi.string().required(),
  lastName: Joi.string().required(),
  phoneNumber: Joi.string().min(11).max(11).required().messages({
    "string.min": "Phone number must be 11 digit long",
    "string.max": "Phone number must be 11 digit long",
  }),

  // Therapist-specific fields (optional unless role is therapist)
  experience: Joi.number().when("role", {
    is: "therapist",
    then: Joi.required(),
    otherwise: Joi.optional(),
  }),
  specialties: Joi.array().items(Joi.object()),
  bio: Joi.string().allow("").max(500),
});

// Middleware function to execute the validation
const validateUser = (req, res, next) => {
  const { error } = userValidationSchema.validate(req.body, {
    abortEarly: false,
  });

  if (error) {
    const errorMessages = error.details.map((detail) => detail.message);
    return res.status(400).json({ success: false, errors: errorMessages });
  }

  next();
};

export { validateUser };
