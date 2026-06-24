import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { VehicleFactory, type VehicleRow } from "@/lib/oop/Vehicle";
import { Booking } from "@/lib/oop/Booking";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/vehicles/$id")({
  head: () => ({ meta: [{ title: "Vehicle Details — RentEase" }] }),
  component: VehicleDetail,
});

function VehicleDetail() {
  const { id } = Route.useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const [row, setRow] = useState<VehicleRow | null>(null);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase
      .from("vehicles")
      .select("*")
      .eq("id", id)
      .maybeSingle()
      .then(({ data }) => setRow(data as VehicleRow | null));
  }, [id]);

  if (!row) return <p className="text-muted-foreground">Loading…</p>;
  const v = VehicleFactory.createVehicle(row);
  const days = start && end ? Booking.computeDays(start, end) : 0;
  const total = days * Number(row.rent_per_day);

  const book = async () => {
    if (!user) return;
    if (!start || !end) return toast.error("Pick rental dates");
    if (new Date(end) < new Date(start)) return toast.error("End date must be after start");
    setBusy(true);
    const res = await Booking.createBooking({
      customerId: user.id,
      vehicleId: row.id,
      startDate: start,
      endDate: end,
      rentPerDay: Number(row.rent_per_day),
    });
    if (res.error) {
      setBusy(false);
      return toast.error(res.error.message);
    }
    await supabase.from("vehicles").update({ status: "Booked" }).eq("id", row.id);
    setBusy(false);
    toast.success("Booking created");
    nav({ to: "/bookings" });
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <Button variant="ghost" size="sm" asChild>
        <Link to="/vehicles">
          <ArrowLeft className="h-4 w-4 mr-1" /> Back to vehicles
        </Link>
      </Button>
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>{row.vehicle_name}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <Row k="Vehicle ID" v={<span className="font-mono">{row.id.slice(0, 8)}</span>} />
            <Row k="Type" v={v.typeName()} />
            <Row k="Brand" v={row.brand} />
            <Row k="Model" v={row.model} />
            <Row
              k="Registration"
              v={<span className="font-mono">{row.registration_number}</span>}
            />
            {row.vehicle_type === "Car" && (
              <Row k="Seating Capacity" v={`${row.seating_capacity ?? "—"} persons`} />
            )}
            {row.vehicle_type === "Bike" && (
              <Row k="Engine" v={`${row.engine_capacity ?? "—"} cc`} />
            )}
            <Row k="Rent / Day" v={`₹${Number(row.rent_per_day).toLocaleString()}`} />
            <Row
              k="Availability"
              v={
                <Badge
                  className={
                    row.status === "Available"
                      ? "bg-success text-success-foreground"
                      : row.status === "Booked"
                        ? "bg-accent text-accent-foreground"
                        : "bg-warning text-warning-foreground"
                  }
                >
                  {row.status}
                </Badge>
              }
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Book this vehicle</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Start Date</Label>
                <Input
                  type="date"
                  value={start}
                  min={new Date().toISOString().slice(0, 10)}
                  onChange={(e) => setStart(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>End Date</Label>
                <Input
                  type="date"
                  value={end}
                  min={start || new Date().toISOString().slice(0, 10)}
                  onChange={(e) => setEnd(e.target.value)}
                />
              </div>
            </div>
            <div className="rounded-md border bg-secondary p-4 text-sm space-y-1">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Days</span>
                <span>{days || "—"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Rate</span>
                <span>₹{Number(row.rent_per_day).toLocaleString()} / day</span>
              </div>
              <div className="flex justify-between font-semibold border-t pt-1 mt-1">
                <span>Total</span>
                <span>₹{total.toLocaleString()}</span>
              </div>
            </div>
            <Button onClick={book} disabled={busy || row.status !== "Available"} className="w-full">
              {row.status !== "Available" ? "Not available" : busy ? "Booking…" : "Confirm Booking"}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex justify-between border-b pb-2">
      <span className="text-muted-foreground">{k}</span>
      <span className="font-medium">{v}</span>
    </div>
  );
}
