import { db } from "./DatabaseConnection";

export type BookingStatus = "Pending" | "Confirmed" | "Completed" | "Cancelled";

export class Booking {
  constructor(
    public bookingId: string,
    public customerId: string,
    public vehicleId: string,
    public startDate: string,
    public endDate: string,
    public totalDays: number,
    public totalAmount: number,
    public status: BookingStatus,
  ) {}

  static computeDays(start: string, end: string): number {
    const s = new Date(start).getTime();
    const e = new Date(end).getTime();
    return Math.max(1, Math.round((e - s) / 86400000) + 1);
  }

  static async createBooking(input: {
    customerId: string;
    vehicleId: string;
    startDate: string;
    endDate: string;
    rentPerDay: number;
  }) {
    const days = Booking.computeDays(input.startDate, input.endDate);
    const total = days * input.rentPerDay;
    return db()
      .from("bookings")
      .insert({
        customer_id: input.customerId,
        vehicle_id: input.vehicleId,
        start_date: input.startDate,
        end_date: input.endDate,
        total_days: days,
        total_amount: total,
        status: "Confirmed",
      })
      .select()
      .single();
  }

  static async cancelBooking(bookingId: string) {
    return db().from("bookings").update({ status: "Cancelled" }).eq("id", bookingId);
  }
}
