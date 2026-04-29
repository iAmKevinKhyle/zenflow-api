import mongoose from "mongoose";
import Booking from "../models/booking.model.js";
import ScheduleBlock from "../models/schedule-block.model.js";


export const createDummyBooking = async () => {
  try {
    const therapistId = '69f177451c0abd6106e497fc';
    const customerId = new mongoose.Types.ObjectId(); // Dummy customer

    // 1. Create the Booking
    const booking = await Booking.create({
      customerId: customerId,
      therapistId: therapistId,
      service: {
        name: "Deep Tissue Massage",
        duration: 60,
        price: 1200
      },
      schedule: {
        date: new Date('2026-05-15'), // Future date
        startTime: "14:00"
      },
      location: {
        address: "Ayala Malls Manila Bay, Parañaque, Metro Manila",
        coordinates: [120.9881, 14.5218] // [lng, lat]
      },
      status: 'confirmed',
      paymentStatus: 'locked',
      totalAmount: 1200
    });

    // 2. Create the Schedule Block (so the therapist's calendar reflects the booking)
    await ScheduleBlock.create({
      therapistId: therapistId,
      date: new Date('2026-05-15'),
      startTime: "14:00",
      endTime: "15:00", // StartTime + Duration
      type: 'booking',
      bookingId: booking._id
    });

    console.log('Dummy booking and schedule block created successfully!');
    process.exit();
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

// Ensure you are connected to MongoDB before running
// createDummyBooking();