import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Payment, type PaymentMethod } from "@/lib/oop/Payment";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";

const search = z.object({ booking: z.string().optional() });

export const Route = createFileRoute("/_authenticated/payments")({
  head: () => ({ meta: [{ title: "Payments — RentEase" }] }),
  validateSearch: search,
  component: PaymentsPage,
});

type Row = {
  id: string;
  amount: number;
  payment_method: string;
  payment_status: string;
  payment_date: string;
  bookings: {
    id: string;
    customer_id: string;
    profiles: { full_name: string; email: string } | null;
    vehicles: { vehicle_name: string } | null;
  } | null;
};

type PendingBooking = {
  id: string;
  total_amount: number;
  start_date: string;
  end_date: string;
  total_days: number;
  vehicles: { vehicle_name: string } | null;
  profiles: { full_name: string; email: string } | null;
};

function PaymentsPage() {
  const { role, user } = useAuth();
  const isAdmin = role === "admin";
  const { booking: bookingId } = Route.useSearch();
  const [rows, setRows] = useState<Row[]>([]);
  const [pendingBooking, setPendingBooking] = useState<PendingBooking | null>(null);
  const [method, setMethod] = useState<PaymentMethod>("UPI");
  const [open, setOpen] = useState(false);

  const load = useCallback(async () => {
    const q = supabase
      .from("payments")
      .select("*, bookings(id, customer_id, profiles(full_name,email), vehicles(vehicle_name))")
      .order("payment_date", { ascending: false });
    const { data } = await q;
    let list = (data as unknown as Row[]) ?? [];
    if (!isAdmin && user) {
      list = list.filter((p) => p.bookings?.customer_id === user.id);
    }
    setRows(list);
  }, [isAdmin, user]);
  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!bookingId) return;
    (async () => {
      const { data } = await supabase
        .from("bookings")
        .select("*, vehicles(vehicle_name), profiles(full_name,email)")
        .eq("id", bookingId)
        .maybeSingle();
      if (data) {
        setPendingBooking(data as unknown as PendingBooking);
        setOpen(true);
      }
    })();
  }, [bookingId]);

  const pay = async () => {
    if (!pendingBooking) return;
    const res = await Payment.processPayment({
      bookingId: pendingBooking.id,
      amount: Number(pendingBooking.total_amount),
      method,
    });
    if (res.error) return toast.error(res.error.message);
    toast.success("Payment successful");
    setOpen(false);
    setPendingBooking(null);
    load();
  };

  const download = (p: Row) => {
    const txt = Payment.generateReceipt({
      paymentId: p.id,
      bookingId: p.bookings?.id ?? "",
      amount: Number(p.amount),
      paymentMethod: p.payment_method,
      paymentDate: p.payment_date,
      customerName: p.bookings?.profiles?.full_name || p.bookings?.profiles?.email || "Customer",
      vehicleName: p.bookings?.vehicles?.vehicle_name ?? "—",
    });
    const blob = new Blob([txt], { type: "text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `receipt-${p.id.slice(0, 8)}.txt`;
    a.click();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Payments</h2>
        <p className="text-sm text-muted-foreground">
          {isAdmin ? "All transactions in the system." : "Your payment history and receipts."}
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Transactions</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Payment ID</TableHead>
                <TableHead>Booking</TableHead>
                {isAdmin && <TableHead>Customer</TableHead>}
                <TableHead>Vehicle</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Receipt</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-mono text-xs">{p.id.slice(0, 8)}</TableCell>
                  <TableCell className="font-mono text-xs">{p.bookings?.id.slice(0, 8)}</TableCell>
                  {isAdmin && (
                    <TableCell>
                      {p.bookings?.profiles?.full_name || p.bookings?.profiles?.email}
                    </TableCell>
                  )}
                  <TableCell>{p.bookings?.vehicles?.vehicle_name}</TableCell>
                  <TableCell>₹{Number(p.amount).toLocaleString()}</TableCell>
                  <TableCell>{p.payment_method}</TableCell>
                  <TableCell>
                    <Badge
                      className={
                        p.payment_status === "Successful"
                          ? "bg-success text-success-foreground"
                          : p.payment_status === "Failed"
                            ? "bg-destructive text-destructive-foreground"
                            : "bg-warning text-warning-foreground"
                      }
                    >
                      {p.payment_status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm">
                    {new Date(p.payment_date).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="text-right">
                    {p.payment_status === "Successful" && (
                      <Button size="sm" variant="outline" onClick={() => download(p)}>
                        <Download className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {rows.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={isAdmin ? 9 : 8}
                    className="text-center text-muted-foreground py-8"
                  >
                    No payments yet.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Pay for Booking</DialogTitle>
          </DialogHeader>
          {pendingBooking && (
            <div className="space-y-4">
              <div className="rounded-md border bg-secondary p-4 text-sm space-y-1">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Vehicle</span>
                  <span>{pendingBooking.vehicles?.vehicle_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Dates</span>
                  <span>
                    {pendingBooking.start_date} → {pendingBooking.end_date}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Days</span>
                  <span>{pendingBooking.total_days}</span>
                </div>
                <div className="flex justify-between font-semibold border-t pt-1 mt-1">
                  <span>Amount</span>
                  <span>₹{Number(pendingBooking.total_amount).toLocaleString()}</span>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Payment Method</Label>
                <Select value={method} onValueChange={(v) => setMethod(v as PaymentMethod)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="UPI">UPI</SelectItem>
                    <SelectItem value="Credit Card">Credit Card</SelectItem>
                    <SelectItem value="Debit Card">Debit Card</SelectItem>
                    <SelectItem value="Cash">Cash</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button onClick={pay}>Pay Now</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
