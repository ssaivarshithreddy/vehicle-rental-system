import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { VehicleFactory, type VehicleRow } from "@/lib/oop/Vehicle";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/vehicles/")({
  head: () => ({ meta: [{ title: "Vehicles — RentEase" }] }),
  component: VehiclesPage,
});

function statusBadge(s: string) {
  const cls =
    s === "Available"
      ? "bg-success text-success-foreground"
      : s === "Booked"
        ? "bg-accent text-accent-foreground"
        : "bg-warning text-warning-foreground";
  return <Badge className={cls}>{s}</Badge>;
}

function VehiclesPage() {
  const { role } = useAuth();
  const isAdmin = role === "admin";
  const [rows, setRows] = useState<VehicleRow[]>([]);
  const [q, setQ] = useState("");
  const [type, setType] = useState<string>("all");

  const load = async () => {
    const { data } = await supabase.from("vehicles").select("*").order("vehicle_name");
    setRows((data ?? []) as VehicleRow[]);
  };
  useEffect(() => {
    load();
  }, []);

  const filtered = rows.filter(
    (r) =>
      (type === "all" || r.vehicle_type === type) &&
      (q === "" ||
        `${r.vehicle_name} ${r.brand} ${r.model} ${r.registration_number}`
          .toLowerCase()
          .includes(q.toLowerCase())),
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Vehicles</h2>
          <p className="text-sm text-muted-foreground">
            Browse the fleet.{" "}
            {isAdmin ? "Add, edit or remove vehicles." : "Book any available vehicle."}
          </p>
        </div>
        {isAdmin && <VehicleDialog onSaved={load} />}
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between gap-4">
          <CardTitle className="text-base">Inventory</CardTitle>
          <div className="flex gap-2">
            <Input
              placeholder="Search…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="w-64"
            />
            <Select value={type} onValueChange={setType}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="Car">Car</SelectItem>
                <SelectItem value="Bike">Bike</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Vehicle ID</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Brand</TableHead>
                <TableHead>Registration</TableHead>
                <TableHead>Rent / Day</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((r) => {
                const v = VehicleFactory.createVehicle(r);
                return (
                  <TableRow key={r.id}>
                    <TableCell className="font-mono text-xs">{r.id.slice(0, 8)}</TableCell>
                    <TableCell className="font-medium">{r.vehicle_name}</TableCell>
                    <TableCell>{v.typeName()}</TableCell>
                    <TableCell>{r.brand}</TableCell>
                    <TableCell className="font-mono text-xs">{r.registration_number}</TableCell>
                    <TableCell>₹{Number(r.rent_per_day).toLocaleString()}</TableCell>
                    <TableCell>{statusBadge(r.status)}</TableCell>
                    <TableCell className="text-right space-x-2">
                      <Button asChild variant="outline" size="sm">
                        <Link to="/vehicles/$id" params={{ id: r.id }}>
                          View
                        </Link>
                      </Button>
                      {isAdmin && (
                        <>
                          <VehicleDialog
                            row={r}
                            onSaved={load}
                            trigger={
                              <Button variant="outline" size="sm">
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                            }
                          />
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={async () => {
                              if (!confirm("Delete this vehicle?")) return;
                              const { error } = await supabase
                                .from("vehicles")
                                .delete()
                                .eq("id", r.id);
                              if (error) toast.error(error.message);
                              else {
                                toast.success("Deleted");
                                load();
                              }
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-muted-foreground py-8">
                    No vehicles found.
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

function VehicleDialog({
  row,
  onSaved,
  trigger,
}: {
  row?: VehicleRow;
  onSaved: () => void;
  trigger?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({
    vehicle_name: row?.vehicle_name ?? "",
    vehicle_type: row?.vehicle_type ?? "Car",
    brand: row?.brand ?? "",
    model: row?.model ?? "",
    registration_number: row?.registration_number ?? "",
    rent_per_day: row?.rent_per_day ?? 1000,
    status: row?.status ?? "Available",
    seating_capacity: row?.seating_capacity ?? 5,
    engine_capacity: row?.engine_capacity ?? 150,
  });
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((s) => ({ ...s, [k]: v }));
  const save = async () => {
    const payload = {
      ...f,
      rent_per_day: Number(f.rent_per_day),
      seating_capacity: f.vehicle_type === "Car" ? Number(f.seating_capacity) : null,
      engine_capacity: f.vehicle_type === "Bike" ? Number(f.engine_capacity) : null,
    };
    const res = row
      ? await supabase.from("vehicles").update(payload).eq("id", row.id)
      : await supabase.from("vehicles").insert(payload);
    if (res.error) return toast.error(res.error.message);
    toast.success(row ? "Updated" : "Added");
    setOpen(false);
    onSaved();
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button>
            <Plus className="h-4 w-4 mr-1" /> Add Vehicle
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{row ? "Edit Vehicle" : "Add Vehicle"}</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2 col-span-2">
            <Label>Name</Label>
            <Input value={f.vehicle_name} onChange={(e) => set("vehicle_name", e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Type</Label>
            <Select value={f.vehicle_type} onValueChange={(v) => set("vehicle_type", v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Car">Car</SelectItem>
                <SelectItem value="Bike">Bike</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Status</Label>
            <Select value={f.status} onValueChange={(v) => set("status", v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Available">Available</SelectItem>
                <SelectItem value="Booked">Booked</SelectItem>
                <SelectItem value="Under Maintenance">Under Maintenance</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Brand</Label>
            <Input value={f.brand} onChange={(e) => set("brand", e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Model</Label>
            <Input value={f.model} onChange={(e) => set("model", e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Registration #</Label>
            <Input
              value={f.registration_number}
              onChange={(e) => set("registration_number", e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>Rent / Day (₹)</Label>
            <Input
              type="number"
              value={f.rent_per_day}
              onChange={(e) => set("rent_per_day", e.target.value)}
            />
          </div>
          {f.vehicle_type === "Car" ? (
            <div className="space-y-2">
              <Label>Seating Capacity</Label>
              <Input
                type="number"
                value={f.seating_capacity ?? ""}
                onChange={(e) => set("seating_capacity", e.target.value)}
              />
            </div>
          ) : (
            <div className="space-y-2">
              <Label>Engine (cc)</Label>
              <Input
                type="number"
                value={f.engine_capacity ?? ""}
                onChange={(e) => set("engine_capacity", e.target.value)}
              />
            </div>
          )}
        </div>
        <DialogFooter>
          <Button onClick={save}>{row ? "Save" : "Create"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
