import { db } from "./DatabaseConnection";

export type PaymentMethod = "UPI" | "Credit Card" | "Debit Card" | "Cash";
export type PaymentStatus = "Pending" | "Successful" | "Failed";

export class Payment {
  constructor(
    public paymentId: string,
    public bookingId: string,
    public amount: number,
    public paymentMethod: PaymentMethod,
    public paymentStatus: PaymentStatus,
    public paymentDate: string,
  ) {}

  static async processPayment(input: { bookingId: string; amount: number; method: PaymentMethod }) {
    // Demo gateway: always succeeds
    return db()
      .from("payments")
      .insert({
        booking_id: input.bookingId,
        amount: input.amount,
        payment_method: input.method,
        payment_status: "Successful",
      })
      .select()
      .single();
  }

  static generateReceipt(p: {
    paymentId: string;
    bookingId: string;
    amount: number;
    paymentMethod: string;
    paymentDate: string;
    customerName: string;
    vehicleName: string;
  }) {
    return `RENTEASE — PAYMENT RECEIPT
============================
Receipt #: ${p.paymentId.slice(0, 8).toUpperCase()}
Date     : ${new Date(p.paymentDate).toLocaleString()}

Customer : ${p.customerName}
Vehicle  : ${p.vehicleName}
Booking  : ${p.bookingId.slice(0, 8).toUpperCase()}

Method   : ${p.paymentMethod}
Amount   : INR ${p.amount.toFixed(2)}
Status   : SUCCESSFUL

Thank you for renting with RentEase.
`;
  }
}
