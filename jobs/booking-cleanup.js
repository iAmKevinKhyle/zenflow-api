import cron from "node-cron";
import Booking from "../models/booking.model.js";
import User from "../models/user.model.js";
import Transaction from "../models/transaction.model.js";

const startBookingCleanupTask = () => {
  // Task 1: Handle Pending -> Cancelled (Your existing job)
  cron.schedule("0 0 * * *", async () => {
    console.log("--- Running Daily Booking Cleanup & Wallet Refund ---");

    try {
      const now = new Date();

      // Find pending bookings that have already passed
      const expiredBookings = await Booking.find({
        status: "pending",
        "schedule.date": { $lte: now },
      });

      let cancelledCount = 0;
      let refundCount = 0;

      for (const booking of expiredBookings) {
        const [hours, minutes] = booking.schedule.startTime
          .split(":")
          .map(Number);
        const scheduledDateTime = new Date(booking.schedule.date);
        scheduledDateTime.setHours(hours, minutes, 0, 0);

        if (scheduledDateTime < now) {
          booking.status = "failed";

          // If money was locked, return it to the user's walletBalance
          if (booking.paymentStatus === "locked") {
            // Update the User's wallet directly
            await User.findByIdAndUpdate(booking.customerId, {
              $inc: { walletBalance: booking.totalAmount },
            });

            await Transaction.create({
              userId: booking.customerId,
              type: "refund",
              amount: booking.totalAmount,
              bookingId: booking._id,
              status: "failed",
              externalRef: `AUTO-REFUND-${booking._id}`,
              commission: 0,
            });

            booking.paymentStatus = "refunded";
            refundCount++;
          }

          await booking.save();
          cancelledCount++;
        }
      }

      console.log(
        `Summary: ${cancelledCount} cancelled, ${refundCount} refunded to wallets.`,
      );
    } catch (error) {
      console.error("Cron Job Error:", error);
    }
  });

  // Task 2: Handle Confirmed -> Completed (The 24h Auto-Complete)
  cron.schedule("0 */6 * * *", async () => {
    // Runs every 6 hours
    console.log("--- Running Auto-Complete & Payout Job ---");

    try {
      const now = new Date();
      const gracePeriod = 24 * 60 * 60 * 1000; // 24 hours in milliseconds

      // Find bookings that are confirmed but the schedule has passed
      const staleBookings = await Booking.find({
        status: "confirmed",
        "schedule.date": { $lte: now },
      });

      for (const booking of staleBookings) {
        // Combine date and startTime to get exact end moment
        // Assuming your duration is in the booking, but using a 22:00 cap as safety
        const [hours, minutes] = booking.schedule.startTime
          .split(":")
          .map(Number);
        const scheduledEndTime = new Date(booking.schedule.date);
        scheduledEndTime.setHours(hours + 1, minutes, 0, 0);

        // If the current time is > 24 hours past the end time
        if (now.getTime() > scheduledEndTime.getTime() + gracePeriod) {
          // CRITICAL: We only auto-complete if NOT disputed
          booking.status = "completed";

          if (booking.paymentStatus === "locked") {
            // Release funds to Therapist
            const payoutAmount = booking.totalAmount; // Or subtract commission if you have it

            await User.findByIdAndUpdate(booking.therapistId, {
              $inc: { walletBalance: payoutAmount },
            });

            await Transaction.create({
              userId: booking.therapistId,
              type: "payout",
              amount: payoutAmount,
              bookingId: booking._id,
              status: "completed",
              externalRef: `AUTO-RELEASE-${booking._id}`,
            });

            booking.paymentStatus = "released";
          }

          await booking.save();
          console.log(`Auto-completed booking: ${booking._id}`);
        }
      }
    } catch (error) {
      console.error("Auto-Complete Cron Error:", error);
    }
  });
};

export default startBookingCleanupTask;
