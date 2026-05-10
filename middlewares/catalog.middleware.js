import TherapistProfile from "../models/therapist-profile.model.js";

const catalogResults = () => async (req, res, next) => {
  let finalQuery = { isVerified: true, isAcceptingBookings: true }; // Only show verified therapists in catalog
  
  // 1. SEARCH: Name or Email (Filters against the populated User model)
  // Note: For deep search on populated fields, we often need an aggregate 
  // or we filter the 'userId' field using a sub-query.
  if (req.query.search) {
    const searchKeyword = req.query.search.trim();
    // We will use this in the populate match later, 
    // or you can pre-fetch User IDs if the dataset is small.
  }

  // 2. SPECIALTY FILTER
  if (req.query.specialty && req.query.specialty !== "All") {
    finalQuery["specialties.name"] = req.query.specialty;
  }

  // 3. PRICE FILTER (Max Price)
  if (req.query.maxPrice) {
    finalQuery["specialties.price"] = { $lte: parseInt(req.query.maxPrice) };
  }

  // 4. SORTING LOGIC
  let sortBy = "-createdAt";
  if (req.query.sort) {
    switch (req.query.sort) {
      case "Price: Low to High":
        sortBy = "specialties.price";
        break;
      case "Price: High to Low":
        sortBy = "-specialties.price";
        break;
      case "Highest Rated":
        sortBy = "-ratingAverage";
        break;
      case "Experience":
        sortBy = "-experience";
        break;
      default:
        sortBy = "-createdAt";
    }
  }

  // 5. PAGINATION
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 12;
  const skip = (page - 1) * limit;

  // 6. EXECUTE QUERY
  // We populate userId to get name, email, and profileUrl
  let query = TherapistProfile.find(finalQuery)
    .populate({
      path: "userId",
      select: "firstName lastName email profileUrl addresses",
      match: req.query.search ? {
        $or: [
          { firstName: { $regex: req.query.search, $options: "i" } },
          { lastName: { $regex: req.query.search, $options: "i" } },
          { "addresses.address": { $regex: req.query.search, $options: "i" } }
        ]
      } : {}
    })
    .sort(sortBy)
    .skip(skip)
    .limit(limit);

  let results = await query;

  // 7. POST-FILTER: Remove results where the 'userId' match failed (if searching)
  // This is a common Mongoose quirk: 'match' in populate returns null for userId if not found.
  if (req.query.search) {
    results = results.filter(item => item.userId !== null);
  }

  let total;
  if (req.query.search) {
    total = results.length; 
  } else {
    total = await TherapistProfile.countDocuments(finalQuery);
  }

  res.catalogResults = {
    success: true,
    count: results.length,
    pagination: {
      total,
      page,
      pages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPrevPage: page > 1,
    },
    data: results,
  };

  next();
};

export default catalogResults;