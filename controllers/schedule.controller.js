import ScheduleBlock from "../models/schedule-block.model.js";

// @desc    Add a personal time block (e.g., Doctor's appointment)
// @route   POST /api/therapist/schedule/block
export const addPersonalBlock = async (req, res, next) => {
  try {
    const { date, startTime, endTime } = req.body;

    // 1. Logic check: Ensure no overlapping blocks exist
    const overlapping = await ScheduleBlock.findOne({
      therapistId: req.user._id,
      date: new Date(date),
      $or: [
        { startTime: { $lt: endTime, $gte: startTime } },
        { endTime: { $gt: startTime, $lte: endTime } },
      ],
    });

    if (overlapping) {
      return res.status(400).json({
        success: false,
        message: "This time slot conflicts with an existing booking or block.",
      });
    }

    const block = await ScheduleBlock.create({
      therapistId: req.user._id,
      date,
      startTime,
      endTime,
      type: "personal_block",
    });

    res.status(201).json({ success: true, data: block });
  } catch (error) {
    next(error);
  }
};

// @desc    Get therapist schedule (Bookings + Blocks)
// @route   GET /api/therapist/schedule?start=2026-05-01&end=2026-05-07
export const getMySchedule = async (req, res, next) => {
  try {
    const { start, end } = req.query;

    const query = { therapistId: req.user._id };

    if (start || end) {
      query.date = {};

      // Normalize dates
      const startDate = start ? new Date(start) : null;
      const endDate = end ? new Date(end) : null;

      // 🧠 Case: same day → expand to full 24 hours
      if (start && end && start === end) {
        const dayStart = new Date(startDate);
        dayStart.setHours(0, 0, 0, 0);

        const dayEnd = new Date(startDate);
        dayEnd.setHours(23, 59, 59, 999);

        query.date.$gte = dayStart;
        query.date.$lte = dayEnd;
      } else {
        // Normal range handling
        if (startDate) {
          startDate.setHours(0, 0, 0, 0);
          query.date.$gte = startDate;
        }

        if (endDate) {
          endDate.setHours(23, 59, 59, 999);
          query.date.$lte = endDate;
        }
      }
    }

    const schedule = await ScheduleBlock.find(query)
      .populate({
        path: "bookingId",
        populate: {
          path: "customerId",
          select: "firstName lastName profileUrl",
        },
      })
      .sort({ date: 1, startTime: 1 });

    res.status(200).json({
      success: true,
      count: schedule.length,
      data: schedule,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Remove a personal block
// @route   DELETE /api/therapist/schedule/:id
export const removeBlock = async (req, res, next) => {
  try {
    const block = await ScheduleBlock.findOne({
      _id: req.params.id,
      therapistId: req.user._id,
    });

    if (!block) return res.status(404).json({ message: "Block not found" });

    // Prevent deleting actual bookings through this route
    if (block.type === "booking") {
      return res
        .status(400)
        .json({
          message:
            "Cannot delete a booking block here. Use booking cancellation logic.",
        });
    }

    await block.deleteOne();
    res.status(200).json({ success: true, message: "Time block removed" });
  } catch (error) {
    next(error);
  }
};
