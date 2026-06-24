import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Booking } from "@/lib/oop/Booking";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/bookings")({
  head: () => ({ meta: [{ title: "Bookings — RentEase" }] }),
  component: BookingsPage,
});

type Row = {
  id: string;
  vehicle_id: string;
  start_date: string;
  end_date: string;
  total_days: number;
  total_amount: number;
  status: string;
  created_at: string;
  vehicles: { vehicle_name: string; registration_number: string } | null;
  profiles: { full_name: string; email: string } | null;
  payments: { payment_status: string }[];
};

function statusBadge(s: string) {
  const m: Record<string, string> = {
    Pending: "bg-warning text-warning-foreground",
    Confirmed: "bg-accent text-accent-foreground",
    Completed: "bg-success text-success-foreground",
    Cancelled: "bg-destructive text-destructive-foreground",
  };
  return <Badge className={m[s] ?? ""}>{s}</Badge>;
}

function BookingsPage() {
  const { role, user } = useAuth();
  const isAdmin = role === "admin";
  const [rows, setRows] = useState<Row[]>([]);
  const [filter, setFilter] = useState<"all" | "active" | "completed" | "cancelled">("all");

  const load = useCallback(async () => {
    let q = supabase
      .from("bookings")
      .select(
        "*, vehicles(vehicle_name,registration_number), profiles(full_name,email), payments(payment_status)",
      )
      .order("created_at", { ascending: false });
    if (!isAdmin && user) q = q.eq("customer_id", user.id);
    const { data } = await q;
    setRows((data as unknown as Row[]) ?? []);
  }, [isAdmin, user]);
  useEffect(() => {
    load();
  }, [load]);

  const filtered = rows.filter((r) => {
    if (filter === "all") return true;
    if (filter === "active") return ["Pending", "Confirmed"].includes(r.status);
    if (filter === "completed") return r.status === "Completed";
    if (filter === "cancelled") return r.status === "Cancelled";
    return true;
  });

  const cancel = async (id: string) => {
    if (!confirm("Cancel this booking?")) return;
    const booking = rows.find((r) => r.id === id);
    const { error } = await Booking.cancelBooking(id);
    if (error) toast.error(error.message);
    else {
      if (booking?.vehicle_id) {
        await supabase
          .from("vehicles")
          .update({ status: "Available" })
          .eq("id", booking.vehicle_id);
      }
      toast.success("Cancelled");
      load();
    }
  };

  const setStatus = async (id: string, status: string) => {
    const booking = rows.find((r) => r.id === id);
    const { error } = await supabase.from("bookings").update({ status }).eq("id", id);
    if (error) toast.error(error.message);
    else {
      if (status === "Completed" && booking?.vehicle_id) {
        await supabase
          .from("vehicles")
          .update({ status: "Available" })
          .eq("id", booking.vehicle_id);
      }
      load();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">{isAdmin ? "All Bookings" : "My Bookings"}</h2>
          <p className="text-sm text-muted-foreground">
            {isAdmin ? "Manage every booking in the system." : "View and manage your reservations."}
          </p>
        </div>
        <Button asChild>
          <Link to="/vehicles">New Booking</Link>
        </Button>
      </div>

      <Tabs
        value={filter}
        onValueChange={(v) => setFilter(v as "all" | "active" | "completed" | "cancelled")}
      >
        <TabsList>
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="active">Active</TabsTrigger>
          <TabsTrigger value="completed">Completed</TabsTrigger>
          <TabsTrigger value="cancelled">Cancelled</TabsTrigger>
        </TabsList>
      </Tabs>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Bookings ({filtered.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Booking ID</TableHead>
                {isAdmin && <TableHead>Customer</TableHead>}
                <TableHead>Vehicle</TableHead>
                <TableHead>Dates</TableHead>
                <TableHead>Days</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((r) => {
                const paid = r.payments?.some((p) => p.payment_status === "Successful");
                return (
                  <TableRow key={r.id}>
                    <TableCell className="font-mono text-xs">{r.id.slice(0, 8)}</TableCell>
                    {isAdmin && <TableCell>{r.profiles?.full_name || r.profiles?.email}</TableCell>}
                    <TableCell>{r.vehicles?.vehicle_name}</TableCell>
                    <TableCell className="text-sm">
                      {r.start_date} → {r.end_date}
                    </TableCell>
                    <TableCell>{r.total_days}</TableCell>
                    <TableCell>₹{Number(r.total_amount).toLocaleString()}</TableCell>
                    <TableCell>
                      {paid ? (
                        <Badge className="bg-success text-success-foreground">Paid</Badge>
                      ) : (
                        <Badge variant="outline">Unpaid</Badge>
                      )}
                    </TableCell>
                    <TableCell>{statusBadge(r.status)}</TableCell>
                    <TableCell className="text-right space-x-2">
                      {!paid && r.status !== "Cancelled" && (
                        <Button asChild size="sm">
                          <Link to="/payments" search={{ booking: r.id }}>
                            Pay
                          </Link>
                        </Button>
                      )}
                      {isAdmin && r.status === "Confirmed" && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setStatus(r.id, "Completed")}
                        >
                          Complete
                        </Button>
                      )}
                      {r.status !== "Cancelled" && r.status !== "Completed" && (
                        <Button size="sm" variant="outline" onClick={() => cancel(r.id)}>
                          Cancel
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={9} className="text-center text-muted-foreground py-8">
                    No bookings.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
