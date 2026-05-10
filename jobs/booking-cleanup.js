import cron from 'node-cron';
import Booking from '../models/booking.model.js';
import User from '../models/user.model.js';
import Transaction from '../models/transaction.model.js';

const startBookingCleanupTask = () => {
  cron.schedule('0 0 * * *', async () => {
    console.log('--- Running Daily Booking Cleanup & Wallet Refund ---');
    
    try {
      const now = new Date();

      // Find pending bookings that have already passed
      const expiredBookings = await Booking.find({
        status: 'pending',
        'schedule.date': { $lte: now }
      });

      let cancelledCount = 0;
      let refundCount = 0;

      for (const booking of expiredBookings) {
        const [hours, minutes] = booking.schedule.startTime.split(':').map(Number);
        const scheduledDateTime = new Date(booking.schedule.date);
        scheduledDateTime.setHours(hours, minutes, 0, 0);

        if (scheduledDateTime < now) {
          booking.status = 'failed';

          // If money was locked, return it to the user's walletBalance
          if (booking.paymentStatus === 'locked') {
            
            // Update the User's wallet directly
            await User.findByIdAndUpdate(booking.customerId, {
              $inc: { walletBalance: booking.totalAmount }
            });

            await Transaction.create({
              userId: booking.customerId,
              type: 'refund',
              amount: booking.totalAmount,
              bookingId: booking._id,
              status: 'failed',
              externalRef: `AUTO-REFUND-${booking._id}`,
              commission: 0 
            });

            booking.paymentStatus = 'refunded';
            refundCount++;
          }

          await booking.save();
          cancelledCount++;
        }
      }

      console.log(`Summary: ${cancelledCount} cancelled, ${refundCount} refunded to wallets.`);
      
    } catch (error) {
      console.error('Cron Job Error:', error);
    }
  });
};

export default startBookingCleanupTask;