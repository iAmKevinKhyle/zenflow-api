const advancedResults = (model, populate, populateCol = "") => async (req, res, next) => {
  let query;

  // 1. Copy req.query
  const reqQuery = { ...req.query };

  // 2. Fields to exclude from direct matching
  const removeFields = ["select", "sort", "page", "limit", "search"];
  removeFields.forEach((param) => delete reqQuery[param]);

  // 3. Create query string for basic filtering (role, status, etc.)
  let queryStr = JSON.stringify(reqQuery);
  let finalQuery = JSON.parse(queryStr);

  // 4. ADD SEARCH CAPABILITY (Email and Name)
  // Todo: Fix full name and name search capability
  if (req.query.search) {
    const searchKeyword = req.query.search.trim();

    // We use $or to search across multiple fields
    finalQuery.$or = [
      { email: { $regex: searchKeyword, $options: "i" } },
      { firstName: { $regex: searchKeyword, $options: "i" } },
      { lastName: { $regex: searchKeyword, $options: "i" } },
    ];

    // Optional: Handle "First Last" full name search
    const nameParts = searchKeyword.split(" ");
    if (nameParts.length > 1) {
      finalQuery.$or.push({
        $and: [
          { firstName: { $regex: nameParts[0], $options: "i" } },
          {
            lastName: {
              $regex: nameParts[nameParts.length - 1],
              $options: "i",
            },
          },
        ],
      });
    }
  }

  // 5. Initialize the Mongoose Query
  query = model.find(finalQuery).select("-password");

  // 6. Select Fields
  // todo: fix select fields, its only returning _id
  if (req.query.select) {
    const fields = req.query.select.split(",").join(" ");
    query = query.select(fields);
  }

  // 7. Sort
  // todo: test sort capability
  if (req.query.sort) {
    const sortBy = req.query.sort.split(",").join(" ");
    query = query.sort(sortBy);
  } else {
    query = query.sort("-createdAt");
  }

  // 8. Pagination Logic
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 10;
  const skip = (page - 1) * limit;

  query = query.skip(skip).limit(limit);

  if (populate) {
    query = query.populate(populate, populateCol);
  }

  // 9. Execute Query
  const results = await query;

  // 10. Get total count for metadata (including filters/search)
  const total = await model.countDocuments(finalQuery);

  res.advancedResults = {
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

export default advancedResults;
